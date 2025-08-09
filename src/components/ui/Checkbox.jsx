import React from "react";

export const Checkbox = React.forwardRef(({ id, checked, onCheckedChange }, ref) => {
  return (
    <input
      type="checkbox"
      id={id}
      ref={ref}
      checked={checked}
      onChange={(e) => onCheckedChange?.(e.target.checked)}
      className="h-5 w-5 accent-blue-600"
    />
  );
});
