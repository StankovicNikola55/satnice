import { useState } from "react";

export function Tooltip({ children, content, side = "right" }) {
  const [visible, setVisible] = useState(false);

  return (
    <div
      className="relative flex items-center"
      onMouseEnter={() => setVisible(true)}
      onMouseLeave={() => setVisible(false)}
    >
      {children}
      {visible && (
        <div
          className={`absolute whitespace-nowrap z-50 bg-black text-white text-xs px-2 py-1 rounded shadow-lg ${
            side === "right" ? "left-full ml-2" : "right-full mr-2"
          }`}
        >
          {content}
        </div>
      )}
    </div>
  );
}
