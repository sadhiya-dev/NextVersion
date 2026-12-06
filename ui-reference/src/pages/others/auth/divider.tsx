import { cn } from "@/utils";

export interface AuthDividerProps {
  label?: string;
  className?: string;
}

export default function AuthDivider({
  label = "OR",
  className,
}: AuthDividerProps) {
  return (
    <div className={cn("relative py-3 sm:py-5", className)}>
      <div className="absolute inset-0 flex items-center">
        <div className="w-full border-t border-[#d8d2e7]" />
      </div>
      <div className="relative flex justify-center text-sm">
        <span className="bg-[#fbf8ff] px-4 py-1 text-sm text-[#555a78]">
          {label}
        </span>
      </div>
    </div>
  );
}
