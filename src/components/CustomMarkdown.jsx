import { useMemo, useState } from "react";
import Markdown from "markdown-to-jsx";
import PropTypes from "prop-types";
import "../styles/tableStyle.css";
import "../styles/sourcesModal.css";
// Import your API configuration
import { API_CONFIG } from "../services/Config/ApiConfig";

const CustomMarkdown = ({ text, sources = [] }) => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedSource, setSelectedSource] = useState(null);
  const [pdfUrl, setPdfUrl] = useState("");
  const [pdfLoadError, setPdfLoadError] = useState(false);

  const isValidText = typeof text === "string";

  // Helper function to check if URL is a PDF
  const isPdfUrl = (url) => {
    if (!url || typeof url !== "string") return false;
    return (
      url.toLowerCase().includes(".pdf") || url.toLowerCase().endsWith(".pdf")
    );
  };

  // Helper function to check if URL is SharePoint
  const isSharePointUrl = (url) => {
    return (
      url && (url.includes("sharepoint.com") || url.includes(".sharepoint."))
    );
  };

  // Helper function to get SharePoint PDF proxy URL using your existing Graph API service
  const getSharePointPdfUrl = (originalUrl) => {
    const baseUrl = API_CONFIG.BASE_API_URL.replace(/\/$/, "");
    const params = new URLSearchParams({
      file_path: originalUrl,
    });
    const proxyUrl = `${baseUrl}/sharepoint/pdf?${params.toString()}`;

    console.log("=== PROXY URL GENERATION ===");
    console.log("Original URL:", originalUrl);
    console.log("Base API URL:", baseUrl);
    console.log("Generated Proxy URL:", proxyUrl);
    console.log(
      "Proxy URL valid (no sharepoint.com):",
      !proxyUrl.includes("sharepoint.com")
    );
    console.log("============================");

    return proxyUrl;
  };

  // Handle iframe load errors
  const handleIframeError = (event) => {
    console.log("PDF iframe loading failed");
    console.log("Error event:", event);
    console.log("Current iframe src:", event.target?.src);
    setPdfLoadError(true);
  };

  // Handle iframe load success
  const handleIframeLoad = (event) => {
    console.log("PDF iframe loaded successfully");
    console.log("Loaded URL:", event.target?.src);
    setPdfLoadError(false);
  };

  // --- Normalize sources for pills ---
  const normalizedSources = useMemo(() => {
    if (!Array.isArray(sources)) return [];
    return sources.map((s, i) => {
      const meta = s.metadata || {};
      const titleFromMeta =
        meta.source_title ||
        (meta.file_path ? meta.file_path.split("/").pop() : null);

      return {
        indexLabel: `Source ${i + 1}`,
        title: s.title || s.source_title || titleFromMeta || "Untitled Source",
        metadata: meta,
        content: s.full_content || s.content || "",
      };
    });
  }, [sources]);

  // --- Final markdown (text is already cleaned) ---
  const finalMarkdown = useMemo(() => {
    if (!isValidText) return "";
    return text;
  }, [text, isValidText]);

  if (!isValidText) return "";

  return (
    <div>
      {/* 1) Markdown content */}
      <Markdown
        className="markdown-wrapper"
        options={{
          overrides: {
            a: {
              component: ({ href, children, ...props }) => (
                <a
                  href={href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="link"
                  {...props}
                >
                  {children}
                </a>
              ),
            },
          },
        }}
      >
        {finalMarkdown}
      </Markdown>

      {/* 2) Source pills */}
      {normalizedSources.length > 0 && (
        <div className="sources-section">
          <div className="sources-label">Sources:</div>

          <div className="sources-container">
            {normalizedSources.map((src, idx) => (
              <button
                key={idx}
                className="source-pill"
                onClick={() => {
                  setSelectedSource(src);
                  setIsModalOpen(true);

                  // Automatically load PDF if available
                  const pdfFilePath = src.metadata?.file_path;
                  if (pdfFilePath && isPdfUrl(pdfFilePath)) {
                    console.log("Auto-loading PDF:", pdfFilePath);
                    setPdfUrl(pdfFilePath);
                    setPdfLoadError(false);
                  } else {
                    setPdfUrl("");
                  }
                }}
                title={src.title}
              >
                {src.indexLabel}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* 3) PDF-Only Modal */}
      {isModalOpen && selectedSource && (
        <div
          className="source-modal-overlay"
          onClick={() => {
            setIsModalOpen(false);
            setPdfUrl("");
          }}
        >
          <dialog
            className="source-modal"
            onClick={(e) => e.stopPropagation()}
            aria-modal="true"
            style={{
              maxWidth: "75vw",
              maxHeight: "80vh",
              width: "75vw",
              height: "80vh",
            }}
          >
            <div className="source-modal-header">
              <div className="modal-header">
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  className="bookmark-icon"
                  viewBox="0 0 24 24"
                  fill="#1E73E8"
                >
                  <path d="M6 2a2 2 0 0 0-2 2v18l8-4 8 4V4a2 2 0 0 0-2-2H6z" />
                </svg>
                <h3>{selectedSource.title || "PDF Document"}</h3>
              </div>
            </div>

            <div
              className="source-modal-content"
              style={{ height: "calc(80vh - 120px)" }}
            >
              {/* PDF viewer takes full space */}
              <div style={{ width: "100%", height: "100%" }}>
                <div className="pdf-embed-container" style={{ height: "100%" }}>
                  <div
                    className="pdf-embed-area"
                    style={{ height: "100%", position: "relative" }}
                  >
                    {pdfLoadError ? (
                      <div
                        style={{
                          display: "flex",
                          flexDirection: "column",
                          alignItems: "center",
                          justifyContent: "center",
                          height: "100%",
                          padding: "20px",
                          textAlign: "center",
                          background: "#f5f5f5",
                          border: "2px dashed #ccc",
                        }}
                      >
                        <h4>Cannot display PDF</h4>
                        <p>The PDF cannot be loaded in this viewer.</p>
                        <div
                          style={{
                            display: "flex",
                            gap: "10px",
                            marginTop: "15px",
                          }}
                        >
                          <button
                            onClick={() => {
                              // Reset error and try again
                              setPdfLoadError(false);
                            }}
                            style={{
                              background: "#6c757d",
                              color: "white",
                              border: "none",
                              padding: "12px 20px",
                              borderRadius: "4px",
                              cursor: "pointer",
                            }}
                          >
                            Retry
                          </button>
                          <button
                            onClick={() => {
                              // Test the proxy URL directly
                              const testUrl = isSharePointUrl(pdfUrl)
                                ? getSharePointPdfUrl(pdfUrl)
                                : pdfUrl;
                              window.open(testUrl, "_blank");
                            }}
                            style={{
                              background: "#0078d4",
                              color: "white",
                              border: "none",
                              padding: "12px 20px",
                              borderRadius: "4px",
                              cursor: "pointer",
                            }}
                          >
                            Open in New Tab
                          </button>
                        </div>
                      </div>
                    ) : (
                      <iframe
                        key={`${pdfUrl}-${Date.now()}`}
                        src={
                          isSharePointUrl(pdfUrl)
                            ? getSharePointPdfUrl(pdfUrl)
                            : pdfUrl
                        }
                        width="100%"
                        height="100%"
                        title="PDF Viewer"
                        style={{ border: "none" }}
                        onLoad={handleIframeLoad}
                        onError={handleIframeError}
                      />
                    )}
                  </div>
                </div>
              </div>
            </div>

            <div className="source-modal-footer">
              <button
                className="close-btn"
                onClick={() => {
                  setIsModalOpen(false);
                  setPdfUrl("");
                }}
                style={{
                  background: "#6c757d",
                  color: "white",
                  border: "none",
                  padding: "10px 20px",
                  borderRadius: "4px",
                  cursor: "pointer",
                }}
              >
                Close
              </button>
            </div>
          </dialog>
        </div>
      )}
    </div>
  );
};

CustomMarkdown.propTypes = {
  text: PropTypes.string,
  references: PropTypes.shape({
    file_path: PropTypes.string,
    page_numbers: PropTypes.string,
    reference_text: PropTypes.string,
    timestamp: PropTypes.string,
  }),
  sources: PropTypes.arrayOf(
    PropTypes.shape({
      title: PropTypes.string,
      source_title: PropTypes.string,
      full_content: PropTypes.string,
      content: PropTypes.string,
      metadata: PropTypes.object,
    })
  ),
};

export default CustomMarkdown;
