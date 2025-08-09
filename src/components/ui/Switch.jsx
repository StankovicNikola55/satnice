// src/components/ui/switch.jsx
export function Switch({ id, checked, onCheckedChange }) {
  return (
    <label htmlFor={id} className="flex items-center gap-2 cursor-pointer">
      <input
        type="checkbox"
        id={id}
        checked={checked}
        onChange={(e) => onCheckedChange(e.target.checked)}
        className="w-5 h-5 accent-blue-600"
      />
    </label>
  );
}
