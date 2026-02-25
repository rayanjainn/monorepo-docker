"use client";

import { cn } from "@/lib/utils";

interface AvatarProps {
    src?: string | null;
    alt: string;
    fallback: string;
    size?: "sm" | "md" | "lg";
    className?: string;
}

export function Avatar({ src, alt, fallback, size = "md", className }: AvatarProps) {
    const sizeClasses = {
        sm: "h-8 w-8 text-xs",
        md: "h-10 w-10 text-sm",
        lg: "h-14 w-14 text-lg",
    };

    return (
        <div
            className={cn(
                "relative flex shrink-0 overflow-hidden rounded-full",
                "bg-gradient-to-br from-primary/30 to-accent/30",
                "ring-2 ring-border/50",
                sizeClasses[size],
                className
            )}
        >
            {src ? (
                <img
                    src={src}
                    alt={alt}
                    className="aspect-square h-full w-full object-cover"
                />
            ) : (
                <div className="flex h-full w-full items-center justify-center bg-muted font-semibold uppercase text-muted-foreground">
                    {fallback.slice(0, 2)}
                </div>
            )}
        </div>
    );
}
