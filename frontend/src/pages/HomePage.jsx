import HomeMenuView from "../components/HomeMenuView";

export default function HomePage({ activePage, onNavigate }) {
  return <HomeMenuView activePage={activePage} onNavigate={onNavigate} />;
}
