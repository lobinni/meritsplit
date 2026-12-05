import ContractSurface from "./components/ContractSurface";
import Hero from "./components/Hero";
import LiveGuide from "./components/LiveGuide";
import Registry from "./components/Registry";
import SiteFooter from "./components/SiteFooter";
import SiteHeader from "./components/SiteHeader";
import Workspace from "./components/Workspace";
import { useDesk } from "./lib/useDesk";

export default function App() {
  const desk = useDesk();

  return (
    <>
      <SiteHeader desk={desk} />
      <main>
        <Hero />
        <Registry desk={desk} />
        <Workspace desk={desk} />
        <ContractSurface desk={desk} />
        <LiveGuide desk={desk} />
      </main>
      <SiteFooter />
    </>
  );
}
