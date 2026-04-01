import { createRef } from "react";

/** Holds a function (set from inside the Canvas) that captures a centered screenshot */
export const screenshotRef = createRef<(() => Promise<string | null>)>() as React.MutableRefObject<(() => Promise<string | null>) | null>;
