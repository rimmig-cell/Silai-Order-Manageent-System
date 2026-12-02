"use client";

export default function GlobalError({ reset }: { error: Error; reset: () => void }) {
  return (
    <html lang="en">
      <body
        style={{
          fontFamily: "system-ui, sans-serif",
          minHeight: "100vh",
          display: "grid",
          placeItems: "center",
          textAlign: "center",
          background: "#faf9f2",
          color: "#1f3a2c",
        }}
      >
        <div>
          <h1 style={{ fontSize: "2rem", marginBottom: 8 }}>Something went wrong</h1>
          <p style={{ marginBottom: 20, opacity: 0.7 }}>An unexpected error occurred.</p>
          <button
            onClick={reset}
            style={{
              background: "#2f6b45",
              color: "white",
              border: 0,
              borderRadius: 999,
              padding: "10px 24px",
              fontSize: 16,
              cursor: "pointer",
            }}
          >
            Try again
          </button>
        </div>
      </body>
    </html>
  );
}
