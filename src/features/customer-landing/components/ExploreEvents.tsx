import HowItWorksMobile from "./HowItWorksMobile";
import HowItWorksShowcase from "./HowItWorksShowcase";

export default function ExploreEvents() {
  return (
    <>
      {/* The four-step showcase: tabbed panels on desktop, a swipeable version below lg. */}
      <HowItWorksShowcase />
      <HowItWorksMobile />
    </>
  );
}
