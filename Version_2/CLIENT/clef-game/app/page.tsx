import Image from "next/image";

import Clef from "@/components/Clef";
import GClef from "@/components/GClef";
import Piano from "@/components/Piano";





export default function Home() {
  return (

    <main>
      <Clef />
      <Piano />
      {/* <GClef></GClef> */}
    </main>

  );
}
