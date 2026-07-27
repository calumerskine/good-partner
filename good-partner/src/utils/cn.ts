import { twMerge } from "tailwind-merge";
import { type ClassValue, clsx } from "clsx";

export function cn(...classes: ClassValue[]): string {
  return twMerge(clsx(classes));
}
