import React, { useState, useEffect } from "react";

const CreateEmailCampaign = ({ onClose }) => {
  const [isClosing, setIsClosing] = useState(false);

  useEffect(() => {
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = "auto";
    };
  }, []);

  const handleClose = () => {
    setIsClosing(true);
    setTimeout(() => {
      onClose();
    }, 250);
  };

  return (
    <div
      className={`fixed inset-0 flex items-center justify-center z-50 transition-opacity duration-250 ${
        isClosing ? "opacity-0" : "opacity-100"
      }`}
      style={{
        backgroundColor: "rgba(15, 23, 42, 0.55)",
        backdropFilter: "blur(12px)",
      }}
    >
      <style>{`
        .modal-container {
          transition: transform 250ms, opacity 250ms;
          transform: scale(0.95);
          opacity: 0;
        }
        .modal-container.open {
          transform: scale(1);
          opacity: 1;
        }
        .modal-container.closing {
          transform: scale(0.95);
          opacity: 0;
        }
        .sapcon-glow {
          box-shadow: 0 0 20px rgba(37, 99, 235, 0.5);
        }
      `}</style>
      <div
        className={`bg-white rounded-lg shadow-lg modal-container ${
          isClosing ? "closing" : "open"
        } sapcon-glow`}
        style={{
          width: "800px",
          borderRadius: "18px",
          border: "1px solid #E8ECF4",
          boxShadow: "0px 25px 80px rgba(0,0,0,0.18)",
        }}
      >
        <div className="p-7 border-b border-gray-200 flex justify-between items-center">
          <div>
            <p className="text-sm text-gray-500">📧 Email Marketing</p>
            <h1
              className="font-bold text-gray-800"
              style={{ fontSize: "30px" }}
            >
              Create Email Campaign
            </h1>
            <p className="text-gray-500 mt-1" style={{ fontSize: "15px" }}>
              Create a personalized email campaign with AI-powered
              recommendations, PDFs, videos, and product cards.
            </p>
          </div>
          <button
            onClick={handleClose}
            className="w-12 h-12 rounded-full bg-gray-100 hover:bg-blue-600 hover:text-white flex items-center justify-center transition-colors"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              className="h-6 w-6"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M6 18L18 6M6 6l12 12"
              />
            </svg>
          </button>
        </div>
        <div className="p-7">
          <div className="flex justify-between items-center mb-6">
            <div className="flex items-center space-x-4">
              <div className="flex items-center space-x-2">
                <div className="w-8 h-8 rounded-full bg-blue-500 text-white flex items-center justify-center">
                  1
                </div>
                <span className="font-semibold">Campaign Details</span>
              </div>
              <div className="flex items-center space-x-2 text-gray-400">
                <div className="w-8 h-8 rounded-full bg-gray-200 flex items-center justify-center">
                  2
                </div>
                <span>Email Builder</span>
              </div>
              <div className="flex items-center space-x-2 text-gray-400">
                <div className="w-8 h-8 rounded-full bg-gray-200 flex items-center justify-center">
                  3
                </div>
                <span>Recommendation</span>
              </div>
              <div className="flex items-center space-x-2 text-gray-400">
                <div className="w-8 h-8 rounded-full bg-gray-200 flex items-center justify-center">
                  4
                </div>
                <span>Review</span>
              </div>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-x-6 gap-y-4">
            <div>
              <label
                className="text-sm font-medium text-gray-700"
                style={{ fontSize: "14px" }}
              >
                Campaign Name
              </label>
              <input
                type="text"
                className="w-full mt-1 p-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500"
                style={{ height: "48px", fontSize: "15px" }}
              />
            </div>
            <div>
              <label
                className="text-sm font-medium text-gray-700"
                style={{ fontSize: "14px" }}
              >
                Industry
              </label>
              <input
                type="text"
                className="w-full mt-1 p-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500"
                style={{ height: "48px", fontSize: "15px" }}
              />
            </div>
            <div>
              <label
                className="text-sm font-medium text-gray-700"
                style={{ fontSize: "14px" }}
              >
                Campaign Type
              </label>
              <input
                type="text"
                className="w-full mt-1 p-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500"
                style={{ height: "48px", fontSize: "15px" }}
              />
            </div>
            <div>
              <label
                className="text-sm font-medium text-gray-700"
                style={{ fontSize: "14px" }}
              >
                Customer Segment
              </label>
              <input
                type="text"
                className="w-full mt-1 p-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500"
                style={{ height: "48px", fontSize: "15px" }}
              />
            </div>
            <div>
              <label
                className="text-sm font-medium text-gray-700"
                style={{ fontSize: "14px" }}
              >
                Subject Line
              </label>
              <input
                type="text"
                className="w-full mt-1 p-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500"
                style={{ height: "48px", fontSize: "15px" }}
              />
            </div>
            <div>
              <label
                className="text-sm font-medium text-gray-700"
                style={{ fontSize: "14px" }}
              >
                Campaign Goal
              </label>
              <input
                type="text"
                className="w-full mt-1 p-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500"
                style={{ height: "48px", fontSize: "15px" }}
              />
            </div>
            <div>
              <label
                className="text-sm font-medium text-gray-700"
                style={{ fontSize: "14px" }}
              >
                Preview Text
              </label>
              <input
                type="text"
                className="w-full mt-1 p-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500"
                style={{ height: "48px", fontSize: "15px" }}
              />
            </div>
            <div>
              <label
                className="text-sm font-medium text-gray-700"
                style={{ fontSize: "14px" }}
              >
                Language
              </label>
              <input
                type="text"
                className="w-full mt-1 p-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500"
                style={{ height: "48px", fontSize: "15px" }}
              />
            </div>
            <div>
              <label
                className="text-sm font-medium text-gray-700"
                style={{ fontSize: "14px" }}
              >
                Sender Name
              </label>
              <input
                type="text"
                className="w-full mt-1 p-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500"
                style={{ height: "48px", fontSize: "15px" }}
              />
            </div>
            <div className="flex items-center">
              <input type="checkbox" className="h-4 w-4 text-blue-600" />
              <label
                className="ml-2 text-sm font-medium text-gray-700"
                style={{ fontSize: "14px" }}
              >
                AI Recommendation
              </label>
            </div>
            <div>
              <label
                className="text-sm font-medium text-gray-700"
                style={{ fontSize: "14px" }}
              >
                Reply Email
              </label>
              <input
                type="text"
                className="w-full mt-1 p-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500"
                style={{ height: "48px", fontSize: "15px" }}
              />
            </div>
            <div className="flex items-center">
              <input type="checkbox" className="h-4 w-4 text-blue-600" />
              <label
                className="ml-2 text-sm font-medium text-gray-700"
                style={{ fontSize: "14px" }}
              >
                Enable Tracking
              </label>
            </div>
          </div>
          <div className="mt-6 bg-gray-50 p-4 rounded-lg">
            <div className="flex justify-between items-center">
              <div className="flex items-center">
                <input
                  type="checkbox"
                  className="h-4 w-4 text-blue-600"
                  defaultChecked
                />
                <label className="ml-2 font-semibold text-gray-800">
                  Enable AI Recommendations
                </label>
              </div>
              <div className="flex items-center space-x-2">
                <span className="text-sm text-gray-500">AI Score Preview:</span>
                <span className="text-lg font-bold text-green-500">95%</span>
              </div>
            </div>
            <div className="mt-4 grid grid-cols-3 gap-4">
              <div className="flex items-center">
                <input
                  type="checkbox"
                  className="h-4 w-4 text-blue-600"
                  defaultChecked
                />
                <label className="ml-2 text-sm text-gray-600">
                  Previous Purchase
                </label>
              </div>
              <div className="flex items-center">
                <input
                  type="checkbox"
                  className="h-4 w-4 text-blue-600"
                  defaultChecked
                />
                <label className="ml-2 text-sm text-gray-600">Industry</label>
              </div>
              <div className="flex items-center">
                <input type="checkbox" className="h-4 w-4 text-blue-600" />
                <label className="ml-2 text-sm text-gray-600">
                  Application
                </label>
              </div>
              <div className="flex items-center">
                <input
                  type="checkbox"
                  className="h-4 w-4 text-blue-600"
                  defaultChecked
                />
                <label className="ml-2 text-sm text-gray-600">
                  Customer Category
                </label>
              </div>
            </div>
          </div>
        </div>
        <div className="p-7 bg-gray-50 border-t border-gray-200 flex justify-between items-center">
          <button
            onClick={handleClose}
            className="text-gray-600 hover:text-gray-800 transition-colors"
            style={{ fontSize: "15px" }}
          >
            Cancel
          </button>
          <button
            className="text-gray-600 hover:text-gray-800 transition-colors"
            style={{ fontSize: "15px" }}
          >
            Save Draft
          </button>
          <button
            className="px-6 py-3 bg-gradient-to-r from-blue-500 to-blue-600 text-white rounded-lg shadow-md hover:shadow-lg transition-shadow"
            style={{ fontSize: "15px" }}
          >
            Next →
          </button>
        </div>
      </div>
    </div>
  );
};

export default CreateEmailCampaign;