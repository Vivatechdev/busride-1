"use client";

import dynamic from "next/dynamic";
import { LoadingState } from "@busride/ui/parent-ui";

export const LazyLiveMap = dynamic(
  () => import("@busride/ui/live-map").then((mod) => mod.LiveMap),
  {
    ssr: false,
    loading: () => <LoadingState rows={4} />,
  },
);
