"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Mic, Youtube, Sparkles, Home, FolderPlus, Video } from "lucide-react";

export function Navigation() {
  const pathname = usePathname();

  const navItems = [
    {
      href: "/",
      label: "Home",
      icon: Home,
    },
    {
      href: "/dashboard",
      label: "Dashboard",
      icon: Sparkles,
    },
    {
      href: "/project/create",
      label: "Create Project",
      icon: FolderPlus,
    },
  ];

  return (
    <Card className="p-4 mb-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-2">
          <Mic className="h-6 w-6 text-blue-600" />
          <h1 className="text-xl font-bold">Voice Research Agent</h1>
        </div>

        <nav className="flex space-x-2">
          {navItems.map(({ href, label, icon: Icon }) => (
            <Button
              key={href}
              asChild
              variant={pathname === href ? "default" : "ghost"}
            >
              <Link href={href} className="flex items-center space-x-2">
                <Icon className="h-4 w-4" />
                <span>{label}</span>
              </Link>
            </Button>
          ))}
        </nav>
      </div>
    </Card>
  );
}