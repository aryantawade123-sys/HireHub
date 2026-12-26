import { useEffect, useRef } from "react";
export default function useDismiss(setOpen) {
  const ref = useRef(null);
  useEffect(() => {
    function dismiss(event) {
      if (
        event.key === "Escape" ||
        (event.type === "pointerdown" && !ref.current?.contains(event.target))
      )
        setOpen(false);
    }
    document.addEventListener("pointerdown", dismiss);
    document.addEventListener("keydown", dismiss);
    return () => {
      document.removeEventListener("pointerdown", dismiss);
      document.removeEventListener("keydown", dismiss);
    };
  }, [setOpen]);
  return ref;
}
