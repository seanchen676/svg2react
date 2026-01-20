import { NextResponse } from "next/server";
import { optimize, type Config } from "svgo";
import { transform } from "@svgr/core";
import jsx from "@svgr/plugin-jsx";
import prettier from "@svgr/plugin-prettier";

export async function POST(request: Request) {
  try {
    const { svg, componentName } = await request.json();

    if (!svg) {
      return NextResponse.json(
        { error: "SVG content is required" },
        { status: 400 }
      );
    }

    const name = componentName || "SvgIcon";

    // 1. Optimize SVG with SVGO
    // We try to keep the config minimal but effective, similar to default svgo behavior.
    const svgoConfig: Config = {
      plugins: [
        {
          name: "preset-default",
          params: {
            overrides: {
              removeViewBox: false, // Keep viewBox for scaling
            },
          },
        } as NonNullable<Config["plugins"]>[number],
        "removeXMLNS", // SVGR handles this usually, but good to clean up
      ],
    };

    const svgoResult = optimize(svg, svgoConfig);

    if ("error" in svgoResult) {
      return NextResponse.json(
        { error: `SVGO Error: ${svgoResult.error}` },
        { status: 500 }
      );
    }

    const optimizedSvg = svgoResult.data;

    // Calculate sizes
    const originalSize = Buffer.byteLength(svg, "utf8");
    const optimizedSize = Buffer.byteLength(optimizedSvg, "utf8");

    // 2. Convert to React Component with SVGR
    const jsCode = await transform(
      optimizedSvg,
      {
        icon: false, // Keep original width/height
        plugins: [jsx, prettier],
        typescript: true,
        jsxRuntime: "automatic", // For React 17+ (Next.js uses this)
        expandProps: "end", // standard behavior: <svg {...props} />
        native: false, // web
      },
      { componentName: name }
    );

    return NextResponse.json({
      code: jsCode,
      info: {
        originalSize,
        optimizedSize,
      },
    });
  } catch (error: unknown) {
    console.error("Conversion error:", error);
    const errorMessage =
      error instanceof Error ? error.message : "Failed to convert SVG";
    return NextResponse.json({ error: errorMessage }, { status: 500 });
  }
}
