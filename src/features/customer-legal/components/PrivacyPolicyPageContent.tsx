import { BODY, Lead, PolicyList, PolicySection, PolicySubheading, PolicyTable } from "./PolicyBlocks";

/** Privacy policy copy and layout from Figma 4316:93984 (laptop) / 4316:93328 (mobile). */
export default function PrivacyPolicyPageContent() {
  return (
    <div className="bg-white">
      <div className="mx-auto flex w-full max-w-[960px] flex-col gap-6 px-4 pt-6 pb-16 md:pt-10 md:pb-20">
        <header className="flex flex-col items-center gap-4 text-center md:gap-8">
          <div className="flex flex-col gap-1 md:gap-5">
            <h1 className="font-figtree text-[28px] leading-9 font-semibold tracking-[-0.56px] text-[#030303] md:text-[48px] md:leading-[1.2] md:tracking-[-0.96px]">
              Eventory Privacy Policy
            </h1>
            <p className="font-figtree text-[14px] leading-5 tracking-[-0.28px] text-[#636363] md:text-[20px] md:tracking-[-0.4px]">
              <strong className="font-bold">Last updated: </strong>December 15, 2026
            </p>
          </div>
          <p className={`${BODY} text-[#636363]`}>
            This Privacy Policy explains how EVENTORY TECH SOLUTIONS PRIVATE LIMITED (&quot;Eventory&quot;, &quot;we&quot;, &quot;us&quot;) collects, uses, shares,
            keeps and protects your personal information. Eventory is an online event planning and vendor booking platform.
          </p>
        </header>

        <article className="flex flex-col gap-10">
          <PolicySection
            title="1. Scope"
            intro={
              <>
                This policy applies to customers and visitors of eventory.in, including when you create an account, book an event, contact us or ask for
                help. It does not cover the information handled for vendor accounts.
                <br />
                <br />
                Please read it before using our services. If you do not agree with it, please do not use them.
              </>
            }
          />

          <PolicySection
            title="2. Information we collect"
            intro="We collect information you give us, some information automatically, and limited information from other services."
          >
            <div className="flex flex-col gap-4 md:gap-6">
              <PolicySubheading>Information you give us</PolicySubheading>
              <PolicyTable
                header={["When", "What we collect"]}
                rows={[
                  [
                    "Creating an account or signing in",
                    "Name, email, phone number, a password or Google / Facebook account ID, and whether your phone or email is verified. Optional: profile picture, date of birth, gender, addresses, favourite event types, notification choices and display theme.",
                  ],
                  [
                    "Booking an event",
                    "Contact name, phone and email; event type, date, time slot, location and guest numbers; special requests, notes and attached images. Optional: alternate coordinator's name and phone, business name and GSTIN, coupon code.",
                  ],
                  [
                    "Paying",
                    "Amount, status and references of each payment. For saved payment methods, a Cashfree reference, the last four digits and the network.",
                  ],
                  ["Using the site", "Wishlist, compare list, cart, recently viewed packages and chosen city"],
                  ["Writing a review", "Star rating, written comment and any photos."],
                  ["Contacting a vendor or us", "Your message and the contact details you enter."],
                ]}
              />
              <p className={BODY}>
                Please give accurate information and keep it up to date. If you share another person&apos;s details, such as an alternate coordinator&apos;s,
                make sure they agree.
              </p>
              <Lead lead="Payment details.">
                You enter card, UPI and net-banking details on the payment page of our payment partner, Cashfree. Eventory does not store them.
              </Lead>
            </div>

            <div className="flex flex-col gap-2.5">
              <PolicySubheading>Information collected automatically</PolicySubheading>
              <PolicyList
                items={[
                  {
                    lead: "Device and network data:",
                    text: "your IP address and browser details, kept with your checkout session, and in standard server request logs.",
                  },
                  {
                    lead: "Advertising identifiers:",
                    text: "at checkout, the Meta browser ID (_fbp), click ID (_fbc) and the click identifier from an ad link, where present.",
                  },
                  {
                    lead: "Location, only if you allow it:",
                    text: "if you agree to share your location, we turn the coordinates into a place name to pre-fill your city or event location. We use OpenStreetMap's public service for this, and for suggestions when you type a place.",
                  },
                  {
                    lead: "Usage data:",
                    text: "pages and items viewed, call and WhatsApp button clicks, forms sent, cart additions, checkout starts and completed bookings. See Cookies and tracking.",
                  },
                  { lead: "Help chat visitor ID:", text: "a random ID if you are not signed in, so your conversation can continue." },
                ]}
              />
            </div>

            <div className="flex flex-col gap-2.5">
              <PolicySubheading>Information from other services</PolicySubheading>
              <PolicyList
                items={[
                  { lead: "Google or Facebook:", text: "if you sign in with them, the name, email and profile picture they share." },
                  { lead: "Cashfree:", text: "payment status." },
                  { lead: "Vendors:", text: "the status of, and decisions on, your bookings." },
                ]}
              />
            </div>
          </PolicySection>

          <PolicySection
            title="3. How we use your information"
            intro="We use your information to run our services, complete your bookings and meet our legal duties. We rely on your consent or another ground permitted by applicable law."
          >
            <PolicyTable
              header={["Purpose", "What it involves"]}
              rows={[
                ["Running your account", "Signing you in and remembering your preferences, wishlist, cart and past bookings."],
                [
                  "Processing bookings",
                  "Creating bookings, checking vendor availability and service area, calculating price, service fee and tax, and generating invoices",
                ],
                ["Payments", "Taking payments and managing refunds and payment schedules."],
                ["Connecting you with vendors", "Sharing what your vendor needs to deliver the service."],
                ["Keeping you informed", "Booking updates and reminders by email, SMS or WhatsApp, based on your profile settings."],
                ["Support", "Answering chats, callback requests and enquiries."],
                ["Improving the platform", "Counting visits and package views and finding which pages and features work."],
                [
                  "Marketing and ad measurement",
                  "Measuring which ads work and, where advertising tags are on, helping show our ads to people similar to our visitors.",
                ],
                ["Safety and fair use", "Limiting abuse, detecting misuse and keeping records needed to resolve disputes."],
                ["Legal and tax", "Tax invoices, accounting and responding to lawful requests."],
              ]}
            />
          </PolicySection>

          <PolicySection title="4. Who we share it with" intro="We share information only as needed for the purposes in this policy.">
            <PolicyTable
              header={["Recipient", "What they receive", "Why"]}
              rows={[
                [
                  "The vendor you book",
                  "Your name, phone, email, event details, notes, attachments and any alternate coordinator. Not your password or payment details.",
                  "To deliver your booking",
                ],
                ["Cashfree", "Order amount, name, phone, email and Eventory customer ID", "Payment processing"],
                [
                  "Google and Meta",
                  "Browser identifiers and page and booking events. Google also receives hashed email and phone for enhanced conversions",
                  "Analytics and ad measurement",
                ],
                ["OpenStreetMap", "Place text or coordinates", "Location suggestions"],
                ["Slack", "Help chat messages and support tickets", "Customer support"],
                ["Google or Facebook sign-in", "The sign-in exchange, if you choose it", "Sign-in"],
              ]}
            />
            <p className={BODY}>We also respond to lawful requests from authorities.</p>
          </PolicySection>

          <PolicySection
            title="6. How long we keep your information"
            intro="Some short-lived data is removed automatically. Other records are kept for as long as needed for the purposes in this policy or as the law requires."
          >
            <PolicyTable
              header={["Information", "How long it is kept"]}
              rows={[
                ["Checkout session", "30 minutes, extended each time you edit it, then removed automatically"],
                ["Guest cart", "30 days, then removed automatically"],
                [
                  "Sign-in tokens",
                  "Access token 24 hours; refresh token 30 days. Refresh tokens are cancelled when you log out, log out everywhere or deactivate your account.",
                ],
                ["Account and profile", "While active, and retained after deactivation"],
                [
                  "Bookings, payments, invoices and transactions",
                  "Not removed automatically; kept for you, the vendor and our accounting and legal records",
                ],
                [
                  "Reviews, wishlist, compare list and recently viewed",
                  "Until you remove them. Recently viewed and guest compare lists stay in your browser.",
                ],
                ["Help chats, enquiries and uploaded files", "Not removed automatically"],
                ["Server logs", "Depends on server settings"],
              ]}
            />
            <Lead lead="Deactivating your account">
              signs you out on all devices. It switches the account off but does not erase it, and it can be switched back on. Your profile and booking
              history are retained. To ask for deletion, contact us. We may keep records needed for legal, tax, accounting, fraud prevention or dispute
              purposes.
            </Lead>
            <p className={BODY}>If a vendor&apos;s account is purged, bookings involving you are kept and the vendor&apos;s details on them are anonymised.</p>
          </PolicySection>

          <PolicySection title="7. Storage and security" intro="We take reasonable security measures to protect your information.">
            <PolicyList
              items={[
                {
                  lead: "Storage:",
                  text: "account, booking, chat, review and payment records are held in a MongoDB database. Uploaded files are held in Amazon Web Services S3 and delivered through CloudFront. Our website and servers run on Amazon Web Services.",
                },
                {
                  lead: "Passwords:",
                  text: "stored only as bcrypt hashes. If you sign in with Google, Facebook or a phone code, we hold no password for you.",
                },
                { lead: "Phone verification:", text: "uses one-time codes sent through AWS Cognito." },
                {
                  lead: "Sign-in protection:",
                  text: "cookies are HttpOnly, SameSite=Lax and, in our live service, sent only over HTTPS. Refresh tokens are stored as one-way hashes, replaced on each use and can be cancelled.",
                },
                { lead: "Payments:", text: "made on Cashfree's hosted page. We verify the signature on Cashfree's payment confirmations." },
                { lead: "Abuse protection:", text: "limits on sign-in and one-time-code attempts, security headers and request validation." },
                {
                  lead: "Access controls:",
                  text: "customers can access only their own account, carts, bookings and payments. Customer pages do not show a vendor's identity documents, bank details, phone or email.",
                },
              ]}
            />
            <p className={BODY}>No internet transmission or storage system is completely secure, so we cannot guarantee absolute security.</p>
          </PolicySection>

          <PolicySection
            title="8. Your rights and choices"
            intro="Depending on applicable law, you can ask to access, correct or delete your information, or object to certain processing."
          >
            <PolicyList
              items={[
                { lead: "Update your account:", text: "use your account settings, or contact us." },
                {
                  lead: "Make a request:",
                  text: "email Contact@eventory.in with your account details and what you need. We may need to verify your identity.",
                },
                {
                  lead: "Withdraw consent:",
                  text: "contact us at any time. This does not affect processing already carried out, or processing allowed on other legal grounds.",
                },
                {
                  lead: "Notifications:",
                  text: "change your choices in your profile. Email and SMS are on by default; WhatsApp is off. We may still send messages necessary to run your account or bookings.",
                },
                { lead: "Location and cookies:", text: "change these in your device or browser settings." },
              ]}
            />
          </PolicySection>

          <PolicySection
            title="9. Children"
            intro="Our services are not directed to children under 18, and we do not knowingly collect their personal information. If you believe a child has given us information, contact us so we can delete it."
          />

          <PolicySection
            title="10. Changes to this policy"
            intro={`We may update this policy. We will post the new version on this page with a new "Last updated" date. We may also notify you of significant changes.`}
          />

          <PolicySection
            title="11. Contact and grievances"
            intro={
              <>
                <strong className="font-bold">EVENTORY TECH SOLUTIONS PRIVATE LIMITED</strong>
                <br />
                13 D. Atmaram House, 1-Tolstoy Marg, Connaught Place, New Delhi, Delhi 110001, India
              </>
            }
          >
            <ul className={`${BODY} list-disc pl-6`}>
              <li>
                <strong className="font-bold">Email:</strong> Contact@eventory.in
              </li>
              <li>
                <strong className="font-bold">Phone:</strong> +91 88007 25840
              </li>
              <li>
                <strong className="font-bold">Grievance contact:</strong> Customer Support Executive (support@eventory.in)
              </li>
            </ul>
          </PolicySection>
        </article>
      </div>
    </div>
  );
}
