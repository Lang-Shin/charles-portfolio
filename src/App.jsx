import { useCallback, useState } from "react";
import HelloSplash from "./components/HelloSplash";
import Navbar from "./components/Navbar";
import Backdrop from "./components/Backdrop";
import Cursor from "./components/Cursor";
import ParticleField from "./components/ParticleField";
import Hero from "./components/Hero";
import InfiniteTicker from "./components/InfiniteTicker";
import Profile from "./components/Profile";
import Skills from "./components/Skills";
import Projects from "./components/Projects";
import Experience from "./components/Experience";
import Certifications from "./components/Certifications";
import Footer from "./components/Footer";

const SESSION_KEY = "hello-intro-played";

const hasPlayed = () => {
  try {
    return sessionStorage.getItem(SESSION_KEY) === "1";
  } catch {
    return false;
  }
};
const markPlayed = () => {
  try {
    sessionStorage.setItem(SESSION_KEY, "1");
  } catch {
    /* storage unavailable: intro simply plays again next visit */
  }
};

export default function App() {
  const [splash, setSplash] = useState(() => !hasPlayed());
  const [heroReady, setHeroReady] = useState(() => hasPlayed());
  const [run, setRun] = useState(0);

  // Hero starts revealing as soon as the splash begins to dissolve.
  const handleLeave = useCallback(() => {
    markPlayed();
    setHeroReady(true);
  }, []);
  const handleDone = useCallback(() => setSplash(false), []);

  const replay = useCallback(() => {
    window.scrollTo({ top: 0 });
    setHeroReady(false);
    setRun((r) => r + 1);
    setSplash(true);
  }, []);

  return (
    <>
      {splash && <HelloSplash key={run} onLeave={handleLeave} onDone={handleDone} />}
      <Backdrop />
      <Cursor />
      <ParticleField />
      <Navbar onReplay={replay} />
      <main>
        <Hero ready={heroReady} />
        <Profile />
        <Experience />
        <Skills />
        <Projects />
        <InfiniteTicker />
        <Certifications />
      </main>
      <Footer onReplay={replay} />
    </>
  );
}
