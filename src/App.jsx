import { useState } from "react";
import { AnimatePresence } from "framer-motion";
import HelloSplash from "./components/HelloSplash";
import Navbar from "./components/Navbar";
import Hero from "./components/Hero";
import InfiniteTicker from "./components/InfiniteTicker";
import About from "./components/About";
import Projects from "./components/Projects";
import Experience from "./components/Experience";
import Certifications from "./components/Certifications";
import Footer from "./components/Footer";

export default function App() {
  const [splash, setSplash] = useState(true);
  const [run, setRun] = useState(0); // bump to replay

  const replay = () => {
    window.scrollTo({ top: 0 });
    setRun((r) => r + 1);
    setSplash(true);
  };

  return (
    <>
      <AnimatePresence>
        {splash && <HelloSplash key={run} onDone={() => setSplash(false)} />}
      </AnimatePresence>
      <Navbar onReplay={replay} />
      <main>
        <Hero ready={!splash} />
        <InfiniteTicker />
        <About />
        <Projects />
        <Experience />
        <Certifications />
      </main>
      <Footer onReplay={replay} />
    </>
  );
}

