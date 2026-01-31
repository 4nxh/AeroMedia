import { motion } from "framer-motion";
import { Moon, Sun } from "lucide-react";
import { useTheme } from "next-themes";
import { useEffect, useState } from "react";

const ThemeToggle = () => {
    const { theme, setTheme, resolvedTheme } = useTheme();
    const [mounted, setMounted] = useState(false);

    // Prevent hydration mismatch
    useEffect(() => {
        setMounted(true);
    }, []);

    if (!mounted) {
        return (
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-surface-container">
                <div className="h-5 w-5 animate-pulse rounded-full bg-muted" />
            </div>
        );
    }

    const isDark = resolvedTheme === "dark";

    const toggleTheme = () => {
        setTheme(isDark ? "light" : "dark");
    };

    return (
        <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={toggleTheme}
            className="ripple relative flex h-10 w-10 items-center justify-center rounded-full bg-surface-container shadow-elevation-1 transition-all hover:bg-surface-container-high hover:shadow-elevation-2"
            aria-label={`Switch to ${isDark ? "light" : "dark"} mode`}
        >
            <motion.div
                initial={false}
                animate={{
                    rotate: isDark ? 0 : 180,
                    scale: [1, 0.8, 1],
                }}
                transition={{ duration: 0.3, ease: "easeInOut" }}
            >
                {isDark ? (
                    <Moon className="h-5 w-5 text-primary" />
                ) : (
                    <Sun className="h-5 w-5 text-primary" />
                )}
            </motion.div>
        </motion.button>
    );
};

export default ThemeToggle;
