import { useCallback, useState } from "react";
import HelloSplash from "./components/HelloSplash";
import Navbar from "./components/Navbar";
import Backdrop from "./components/Backdrop";
import Cursor from "./components/Cursor";
import ParticleField from "./components/ParticleField";
import Hero from "./components/Hero";
import InfiniteTicker from "./components/InfiniteTicker";
import Profile from "./components/Profile";
import Work from "./components/Work";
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

  // Hero starts revealing as soon as the splash begins to dissolve.
  const handleLeave = useCallback(() => {
    markPlayed();
    setHeroReady(true);
  }, []);
  const handleDone = useCallback(() => setSplash(false), []);

  const intro = splash && !heroReady;

  return (
    <>
      {splash && <HelloSplash onLeave={handleLeave} onDone={handleDone} />}
      <Backdrop />
      <Cursor />
      <ParticleField />
      {/* Behind the intro the page is hidden from keyboard and screen readers, and the menu stays out of sight until the hero starts. */}
      <div inert={intro} className={`transition-opacity duration-700 ${intro ? "opacity-0" : "opacity-100"}`}>
        <Navbar />
      </div>
      <main inert={intro}>
        <Hero ready={heroReady} />
        <InfiniteTicker />
        <Profile />
        <Work />
      </main>
      <div inert={intro}>
        <Footer />
      </div>
    </>
  );
}
