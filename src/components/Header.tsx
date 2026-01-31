
import ThemeToggle from "./ThemeToggle";
import GestureSidebar from "./GestureSidebar";

const Header = () => {
  return (
    <header className="sticky top-0 z-50 w-full border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <div className="container flex h-14 items-center justify-between">
        <div className="flex items-center gap-2">
          <img src="/logo.png" alt="AeroMedia Logo" className="h-8 w-8 rounded-lg" />
          <span className="font-bold">AeroMedia</span>
        </div>

        <div className="flex items-center gap-2">
          <ThemeToggle />
          <GestureSidebar />
        </div>
      </div>
    </header>
  );
};

export default Header;
