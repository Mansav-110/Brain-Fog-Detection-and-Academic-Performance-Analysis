import { Link, useLocation } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Brain, Upload, BarChart3, Cpu, Briefcase, Lightbulb, Moon, Sun } from "lucide-react";
import { Button } from "@/components/ui/button";

const navItems = [
  { to: "/", label: "Upload", icon: Upload },
  { to: "/analysis", label: "Analysis", icon: BarChart3 },
  { to: "/predictions", label: "Predictions", icon: Cpu },
  { to: "/insights", label: "Insights", icon: Lightbulb },
  { to: "/career", label: "Career", icon: Briefcase },
] as const;

export function AppHeader() {
  const location = useLocation();
  const [isDarkMode, setIsDarkMode] = useState(false);

  useEffect(() => {
    const savedTheme = window.localStorage.getItem("brainfog-theme");
    const shouldUseDarkMode =
      savedTheme === "dark" ||
      (savedTheme === null && window.matchMedia("(prefers-color-scheme: dark)").matches);

    document.documentElement.classList.toggle("dark", shouldUseDarkMode);
    setIsDarkMode(shouldUseDarkMode);
  }, []);

  function toggleTheme() {
    const nextThemeIsDark = !isDarkMode;
    document.documentElement.classList.toggle("dark", nextThemeIsDark);
    window.localStorage.setItem("brainfog-theme", nextThemeIsDark ? "dark" : "light");
    setIsDarkMode(nextThemeIsDark);
  }

  return (
    <header className="sticky top-0 z-50 border-b bg-card/80 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4">
        <Link to="/" className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg gradient-primary">
            <Brain className="h-5 w-5 text-primary-foreground" />
          </div>
          <div>
            <h1 className="font-heading text-lg font-bold leading-tight text-foreground">
              BrainFog Analyzer
            </h1>
            <p className="text-[10px] leading-none text-muted-foreground">
              Academic Performance Insights
            </p>
          </div>
        </Link>
        <nav className="flex items-center gap-1" aria-label="Main navigation">
          {navItems.map(({ to, label, icon: Icon }) => {
            const active = location.pathname === to;
            return (
              <Link
                key={to}
                to={to}
                className={`flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                  active
                    ? "bg-primary/10 text-primary"
                    : "text-muted-foreground hover:bg-accent hover:text-accent-foreground"
                }`}
              >
                <Icon className="h-4 w-4" />
                <span className="hidden sm:inline">{label}</span>
              </Link>
            );
          })}
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={toggleTheme}
            title={isDarkMode ? "Switch to light mode" : "Switch to dark mode"}
            aria-label={isDarkMode ? "Switch to light mode" : "Switch to dark mode"}
          >
            {isDarkMode ? <Sun /> : <Moon />}
          </Button>
        </nav>
      </div>
    </header>
  );
}
