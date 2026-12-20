interface RobuxIconProps {
  className?: string;
}

export function RobuxIcon({ className = 'w-5 h-5' }: RobuxIconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      {/* Outer hexagon ring */}
      <path
        d="M12 2.2L20.49 7.1V16.9L12 21.8L3.51 16.9V7.1L12 2.2Z"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      {/* Solid inner hexagon with center square cutout */}
      <path
        fillRule="evenodd"
        clipRule="evenodd"
        d="M12 5.4L17.72 8.7V15.3L12 18.6L6.28 15.3V8.7L12 5.4ZM9.6 9.6V14.4H14.4V9.6H9.6Z"
        fill="currentColor"
      />
    </svg>
  );
}
