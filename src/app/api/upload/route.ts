import { NextRequest, NextResponse } from "next/server";
import { S3Client, PutObjectCommand } from "@aws-sdk/client-s3";
import { v4 as uuidv4 } from "uuid";
import {
  MAX_ANY_BYTES,
  anonymousAllowed,
  checkFile,
  makeLimiter,
  uploaderFromAuth,
} from "./uploadPolicy";

// Per server instance: signed-in uploaders get more room than guests.
// Generous: a vendor adding a whole gallery counts as anonymous wherever
// JWT_SECRET isn't configured.
const anonLimiter = makeLimiter(120, 10 * 60_000);
const userLimiter = makeLimiter(300, 10 * 60_000);

const clientIp = (request: NextRequest) =>
  request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || request.headers.get("x-real-ip") || "unknown";

export async function POST(request: NextRequest) {
  // Who is uploading (a vendor or customer token), and how much.
  const uploader = uploaderFromAuth(request.headers.get("authorization"), process.env.JWT_SECRET);
  const ip = clientIp(request);
  const allowed = uploader ? userLimiter(`${uploader.kind}:${uploader.id}`) : anonLimiter(`ip:${ip}`);
  if (!allowed) {
    return NextResponse.json({ error: "Too many uploads. Please wait a few minutes and try again." }, { status: 429 });
  }
  const declared = Number(request.headers.get("content-length") || 0);
  if (declared > MAX_ANY_BYTES + 1024 * 1024) {
    return NextResponse.json({ error: "The file is too large" }, { status: 413 });
  }

  // Read credentials inside the handler — not at module level.
  // On Amplify/Lambda, module-level code runs at cold-start before env vars
  // are guaranteed to be injected, causing "Could not load credentials" errors.
  const awsRegion =
    process.env.APP_AWS_REGION || process.env.AWS_REGION || "ap-south-1";
  const awsAccessKeyId =
    process.env.APP_AWS_ACCESS_KEY_ID || process.env.AWS_ACCESS_KEY_ID;
  const awsSecretAccessKey =
    process.env.APP_AWS_SECRET_ACCESS_KEY || process.env.AWS_SECRET_ACCESS_KEY;
  const awsBucketName =
    process.env.APP_AWS_S3_BUCKET_NAME ||
    process.env.AWS_S3_BUCKET_NAME ||
    "eventory-bucket";

  // Fail fast with a clear message so we know exactly what is missing
  if (!awsAccessKeyId || !awsSecretAccessKey) {
    console.error("[upload] AWS credentials missing:", {
      hasAppKey: !!process.env.APP_AWS_ACCESS_KEY_ID,
      hasAwsKey: !!process.env.AWS_ACCESS_KEY_ID,
      hasAppSecret: !!process.env.APP_AWS_SECRET_ACCESS_KEY,
      hasAwsSecret: !!process.env.AWS_SECRET_ACCESS_KEY,
    });
    return NextResponse.json(
      {
        error: "Upload service not configured",
        details:
          "AWS credentials are missing. Set APP_AWS_ACCESS_KEY_ID and APP_AWS_SECRET_ACCESS_KEY in Amplify environment variables.",
      },
      { status: 500 }
    );
  }

  const s3Client = new S3Client({
    region: awsRegion,
    credentials: {
      accessKeyId: awsAccessKeyId,
      secretAccessKey: awsSecretAccessKey,
    },
  });

  try {
    const formData = await request.formData();
    const file = formData.get("file");

    if (!file || typeof file === "string") {
      return NextResponse.json({ error: "No file provided" }, { status: 400 });
    }
    if (file.size > MAX_ANY_BYTES) {
      return NextResponse.json({ error: "The file is too large" }, { status: 413 });
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    // The type comes from the bytes and the name's extension, never from
    // the client's Content-Type: the stored extension and Content-Type are
    // ours, so nothing uploaded can be served as a page or a script.
    const checked = checkFile(file.name, buffer.length, buffer.subarray(0, 4096));
    if (!checked.ok) {
      return NextResponse.json({ error: checked.error }, { status: checked.status });
    }
    if (!uploader) {
      const mode = process.env.UPLOAD_AUTH_MODE;
      if (!anonymousAllowed(mode, checked, buffer.length)) {
        return NextResponse.json({ error: "Please log in to upload this file." }, { status: 401 });
      }
      if (checked.kind !== "image") {
        // Report mode: find the remaining callers that upload without a token.
        console.warn(`[upload:${mode || "report"}] ${checked.kind} upload without a token (${buffer.length} bytes) ip=${ip}`);
      }
    }

    const filename = `${uuidv4()}${checked.ext}`;
    const s3Key = `vendors/${filename}`;

    const command = new PutObjectCommand({
      Bucket: awsBucketName,
      Key: s3Key,
      Body: buffer,
      ContentType: checked.mime,
    });

    await s3Client.send(command);

    const fileUrl = process.env.CLOUDFRONT_DOMAIN
      ? `https://${process.env.CLOUDFRONT_DOMAIN}/${s3Key}`
      : `https://${awsBucketName}.s3.${awsRegion}.amazonaws.com/${s3Key}`;

    return NextResponse.json({ success: true, url: fileUrl });
  } catch (error) {
    // Details stay in the server log, not in the response.
    console.error("S3 Upload Error:", error);
    return NextResponse.json({ error: "Failed to upload the file. Please try again." }, { status: 500 });
  }
}
