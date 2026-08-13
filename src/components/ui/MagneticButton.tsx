import { ReactNode, useRef } from "react";
import { motion, useMotionValue, useSpring } from "framer-motion";

type Props = {
  children: ReactNode;
  href?: string;
  onClick?: () => void;
  download?: boolean;
  target?: string;
  variant?: "solid" | "outline";
  className?: string;
};

const spring = { stiffness: 300, damping: 20, mass: 0.4 };

export default function MagneticButton({
  children,
  href,
  onClick,
  download,
  target,
  variant = "solid",
  className = "",
}: Props) {
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const springX = useSpring(x, spring);
  const springY = useSpring(y, spring);
  const base = variant === "solid" ? "btn-web" : "btn-web-outline";

  const onMouseMove = (e: React.MouseEvent<HTMLElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const relX = e.clientX - (rect.left + rect.width / 2);
    const relY = e.clientY - (rect.top + rect.height / 2);
    x.set(relX * 0.35);
    y.set(relY * 0.35);
  };

  const onMouseLeave = () => {
    x.set(0);
    y.set(0);
  };

  const sharedProps = {
    "data-cursor-hover": true,
    onMouseMove,
    onMouseLeave,
    whileTap: { scale: 0.94 },
    style: { x: springX, y: springY },
    className: `${base} ${className}`,
  } as const;

  if (href) {
    return (
      <motion.a href={href} download={download} target={target} rel={target ? "noreferrer" : undefined} {...sharedProps}>
        {children}
      </motion.a>
    );
  }

  return (
    <motion.button type="button" onClick={onClick} {...sharedProps}>
      {children}
    </motion.button>
  );
}
