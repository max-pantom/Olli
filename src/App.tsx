import OlliMonolith from "./OlliMonolith";
import SettingsRoot from "./SettingsRoot";

const olliWin = new URLSearchParams(window.location.search).get("olliWin");

export default function App() {
  if (olliWin === "settings") return <SettingsRoot />;
  return <OlliMonolith />;
}
