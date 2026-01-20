"use client";

import { useState, useEffect } from "react";

export default function Home() {
  const [svgInput, setSvgInput] = useState("");
  const [componentName, setComponentName] = useState("SvgIcon");
  const [reactOutput, setReactOutput] = useState("");
  const [stats, setStats] = useState<{
    originalSize: number;
    optimizedSize: number;
  } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    const signal = controller.signal;

    const timer = setTimeout(async () => {
      if (!svgInput.trim()) {
        setReactOutput("");
        setStats(null);
        setError(null);
        return;
      }

      setLoading(true);
      setError(null);
      setReactOutput("");
      setStats(null);

      try {
        const response = await fetch("/api/convert", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            svg: svgInput,
            componentName: componentName,
          }),
          signal,
        });

        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.error || "轉換失敗");
        }

        if (!signal.aborted) {
          setReactOutput(data.code);
          setStats(data.info);
        }
      } catch (err: unknown) {
        if (signal.aborted) return;
        if (err instanceof Error) {
          if (err.name === "AbortError") return;
          setError(err.message);
        } else {
          setError("發生未知錯誤");
        }
      } finally {
        if (!signal.aborted) {
          setLoading(false);
        }
      }
    }, 800);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [svgInput, componentName]);

  const clearAll = () => {
    setSvgInput("");
    setReactOutput("");
    setError(null);
    setStats(null);
  };

  const copyToClipboard = async () => {
    if (!reactOutput) return;
    try {
      await navigator.clipboard.writeText(reactOutput);
      alert("已複製到剪貼簿");
    } catch (err) {
      console.error("複製失敗", err);
    }
  };

  const formatBytes = (bytes: number) => {
    if (bytes === 0) return "0 B";
    const k = 1024;
    const sizes = ["B", "KB", "MB"];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + " " + sizes[i];
  };

  return (
    <div className="min-h-screen bg-[#1e1e2e] text-gray-200 p-6 flex flex-col font-sans">
      <header className="mb-6">
        <h1 className="text-3xl font-bold text-[#818cf8] mb-2">
          SVG to React Component
        </h1>
        <p className="text-gray-400 text-sm">
          將 SVG 透過 SVGO 壓縮後轉換成 React TypeScript Component
        </p>
      </header>

      <div className="bg-[#262636] p-4 rounded-lg shadow-lg flex flex-col gap-4 flex-1">
        {/* Controls */}
        <div className="flex flex-wrap items-center gap-4">
          <div className="flex items-center gap-2">
            <label htmlFor="componentName" className="text-gray-400 text-sm">
              Component 名稱:
            </label>
            <input
              id="componentName"
              type="text"
              value={componentName}
              onChange={(e) => setComponentName(e.target.value)}
              className="bg-[#181825] border border-gray-700 rounded px-3 py-1.5 focus:outline-none focus:border-[#818cf8]"
              placeholder="SvgIcon"
            />
          </div>

          {loading && (
            <span className="text-gray-400 text-sm flex items-center gap-2 animate-pulse">
              ⚡ 轉換中...
            </span>
          )}

          {stats && (
            <div className="flex items-center gap-3 ml-auto bg-[#181825] px-4 py-2 rounded border border-gray-700 shadow-sm">
              <div className="flex flex-col text-xs gap-1">
                <div className="flex justify-between gap-3">
                  <span className="text-gray-500">原始:</span>
                  <span className="text-red-400 line-through decoration-red-400/50">
                    {formatBytes(stats.originalSize)}
                  </span>
                </div>
                <div className="flex justify-between gap-3">
                  <span className="text-gray-300 font-medium">壓縮後:</span>
                  <span className="text-green-400 font-bold">
                    {formatBytes(stats.optimizedSize)}
                  </span>
                </div>
              </div>
              <div className="h-8 w-px bg-gray-700 mx-1"></div>
              <div className="flex flex-col items-center justify-center">
                <span className="text-[10px] text-gray-500 font-medium whitespace-nowrap">
                  體積減少
                </span>
                <span className="text-green-400 font-bold text-lg leading-none">
                  -
                  {(
                    (1 - stats.optimizedSize / stats.originalSize) *
                    100
                  ).toFixed(1)}
                  %
                </span>
              </div>
            </div>
          )}
        </div>

        {/* Error Message */}
        {error && (
          <div className="bg-red-900/50 border border-red-500/50 text-red-200 px-4 py-2 rounded flex items-center gap-2 text-sm">
            <span>⚠️</span>
            <span>{error}</span>
          </div>
        )}

        {/* Editor Area */}
        <div className="flex-1 grid grid-cols-1 md:grid-cols-2 gap-4 min-h-125">
          {/* SVG Input */}
          <div className="flex flex-col h-full">
            <div className="flex justify-between items-center mb-2">
              <h2 className="text-lg font-semibold flex items-center gap-2">
                <span className="text-red-400">⚓</span> SVG 輸入
              </h2>
              <div className="flex items-center gap-2">
                <span className="text-xs text-gray-500">請貼上 SVG 原始碼</span>
                <button
                  onClick={clearAll}
                  className="text-xs bg-[#313244] hover:bg-[#45475a] px-2 py-1 rounded transition-colors cursor-pointer"
                >
                  清除
                </button>
              </div>
            </div>
            <textarea
              className="flex-1 w-full bg-[#181825] border border-gray-700 rounded p-4 font-mono text-sm leading-relaxed resize-none focus:outline-none focus:border-[#818cf8]"
              value={svgInput}
              onChange={(e) => setSvgInput(e.target.value)}
              placeholder={`<svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
...
</svg>`}
            />
          </div>

          {/* React Output */}
          <div className="flex flex-col h-full">
            <div className="flex justify-between items-center mb-2">
              <h2 className="text-lg font-semibold flex items-center gap-2">
                <span className="text-blue-400">⚛️</span> React Component
              </h2>
              {reactOutput && (
                <button
                  onClick={copyToClipboard}
                  className="text-xs bg-[#313244] hover:bg-[#45475a] px-2 py-1 rounded transition-colors cursor-pointer"
                >
                  複製程式碼
                </button>
              )}
            </div>
            <textarea
              readOnly
              className="flex-1 w-full bg-[#181825] border border-gray-700 rounded p-4 font-mono text-sm leading-relaxed resize-none focus:outline-none text-green-400"
              value={reactOutput}
              placeholder="// React Component 將顯示在這裡 ..."
            />
          </div>
        </div>
      </div>
    </div>
  );
}
