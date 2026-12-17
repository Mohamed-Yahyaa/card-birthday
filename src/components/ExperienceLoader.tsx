"use client";

import dynamic from "next/dynamic";

// The whole experience depends on window, WebGL and Web Audio, so it renders only in the browser.
const Experience = dynamic(() => import("./Experience"), {
  ssr: false,
  loading: () => <div className="fixed inset-0 bg-midnight" />,
});

export function ExperienceLoader() {
  return <Experience />;
}
