import { Footer } from "@/components/site/footer";
import { Header } from "@/components/site/header";
import { LensLink } from "@/components/site/lens";
import { Studio } from "@/components/studio/studio";
import { Tool } from "@/components/tool";
import { SAMPLE } from "@/data/sample";
import { readProfile } from "@/lib/profile/read";
import { lookAt } from "@/lib/review";

// Worked out once while the site is built, so that visitors do not download the reader before they need it.
const sample = lookAt(readProfile(SAMPLE));

export default function Home() {
  return (
    <>
      <Tool header={<Header />}>
        <Studio start="seen" {...sample} title="Rohan is made up. In our model, this is what the first 7.4 seconds with his profile look like.">
          <LensLink href="#content">Now look at yours</LensLink>
        </Studio>
      </Tool>
      <Footer />
    </>
  );
}
