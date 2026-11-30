import { createFileRoute } from "@tanstack/react-router";
import { DotPocket } from "@/components/dot-pocket";

export const Route = createFileRoute("/")({ component: DotPocket });
