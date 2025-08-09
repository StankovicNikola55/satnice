import React from "react";
import videoSrc from "@/assets/bg-video.mp4"; // Uveri se da fajl postoji u /src/assets

export default function VideoBackground() {
  return (
    <div className="absolute inset-0 -z-20 overflow-hidden">
      <video
        autoPlay
        muted
        loop
        playsInline
        className="w-full h-full object-cover opacity-30"
      >
        <source src={videoSrc} type="video/mp4" />
        Tvoj browser ne podržava HTML5 video.
      </video>
    </div>
  );
}
