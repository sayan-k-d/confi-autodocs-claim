import axios from "axios";
import React, { useState, useRef } from "react";
// import './claim.css';
const InsuranceClaimManager = () => {
  const [currentStep, setCurrentStep] = useState(1);
  const [claimData, setClaimData] = useState({});
  const [invoices, setInvoices] = useState([]);
  const [showModal, setShowModal] = useState(false);
  const [claimReference, setClaimReference] = useState("");
  const [totalAmount, setTotalAmount] = useState(0);

  const claimInputRef = useRef(null);
  const invoiceInputRef = useRef(null);

  const maxFileSize = 10 * 1024 * 1024; // 10MB
  const maxInvoiceSize = 5 * 1024 * 1024; // 5MB

  // Utility functions
  const formatFileSize = (bytes) => {
    if (bytes === 0) return "0 Bytes";
    const k = 1024;
    const sizes = ["Bytes", "KB", "MB", "GB"];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + " " + sizes[i];
  };

  const getFileIcon = (mimeType) => {
    if (mimeType.includes("pdf")) return "fa-file-pdf";
    if (mimeType.includes("image")) return "fa-file-image";
    return "fa-file";
  };

  const getRandomDate = () => {
    const start = new Date(2024, 0, 1);
    const end = new Date();
    const randomDate = new Date(
      start.getTime() + Math.random() * (end.getTime() - start.getTime())
    );
    return randomDate.toLocaleDateString();
  };

  const simulateClaimExtraction = () => ({
    claimNumber: "CLM-" + Math.random().toString(36).substr(2, 9).toUpperCase(),
    policyHolder: "John Doe",
    policyNumber:
      "POL-" + Math.random().toString(36).substr(2, 6).toUpperCase(),
    serviceDate: new Date().toLocaleDateString(),
    submissionDate: new Date().toLocaleDateString(),
    claimType: "Medical",
    provider: "General Hospital",
    totalClaimed: Math.floor(Math.random() * 5000) + 1000,
  });

  const simulateInvoiceExtraction = () => {
    const providers = [
      "General Hospital",
      "City Medical Center",
      "Community Clinic",
      "Specialty Care Center",
    ];
    const services = [
      "Consultation",
      "Laboratory Tests",
      "X-Ray",
      "MRI Scan",
      "Surgery",
      "Medication",
    ];

    return {
      provider: providers[Math.floor(Math.random() * providers.length)],
      service: services[Math.floor(Math.random() * services.length)],
      amount: Math.floor(Math.random() * 1000) + 100,
      serviceDate: getRandomDate(),
      invoiceNumber:
        "INV-" + Math.random().toString(36).substr(2, 8).toUpperCase(),
      patientName: claimData.policyHolder || "John Doe",
    };
  };

  // Claim handling functions
  const handleClaimFileUpload = (event) => {
    const file = event.target.files[0];
    if (file) processClaimFile(file);
  };

  const processClaimFile = async (file) => {
    if (!validateClaimFile(file)) return;

    setClaimData((prev) => ({
      ...prev,
      file,
      fileName: file.name,
      fileSize: file.size,
      isProcessing: true,
    }));

    // Simulate extraction delay

    //   const extractedData = simulateClaimExtraction();
    const formData = new FormData();
    formData.append("file", file);
    try {
      const response = await axios.post(
        "https://openaiservices-dfamawfaeacmhhax.canadacentral-01.azurewebsites.net/claimupload",
        formData
      );
      setClaimData((prev) => ({
        ...prev,
        ...response,
        isProcessing: false,
      }));
    } catch (error) {
      console.error("Error extracting text:", error);
    }
  };

  const validateClaimFile = (file) => {
    if (!file.type.includes("pdf")) {
      alert("Please upload a PDF file for the claim document.");
      return false;
    }
    if (file.size > maxFileSize) {
      alert("File size must be less than 10MB.");
      return false;
    }
    return true;
  };

  const removeClaimFile = () => {
    setClaimData({});
    if (claimInputRef.current) claimInputRef.current.value = "";
  };

  // Invoice handling functions
  const handleInvoiceUpload = (event) => {
    const files = Array.from(event.target.files);
    processInvoiceFiles(files);
  };

  const processInvoiceFiles = (files) => {
    files.forEach((file) => {
      if (validateInvoiceFile(file)) addInvoice(file);
    });
  };

  const validateInvoiceFile = (file) => {
    const validTypes = [
      "application/pdf",
      "image/jpeg",
      "image/jpg",
      "image/png",
    ];

    if (!validTypes.includes(file.type)) {
      alert("Please upload PDF, JPG, or PNG files only.");
      return false;
    }
    if (file.size > maxInvoiceSize) {
      alert(`File ${file.name} is too large. Maximum size is 5MB.`);
      return false;
    }
    return true;
  };

  const addInvoice = async (file) => {
    const invoiceId =
      "invoice_" + Date.now() + "_" + Math.random().toString(36).substr(2, 9);
    const newInvoice = {
      id: invoiceId,
      file,
      name: file.name,
      size: file.size,
      status: "processing",
      extractedData: null,
    };

    setInvoices((prev) => [...prev, newInvoice]);

    // Simulate extraction

    const formData = new FormData();
    formData.append("file", file);
    try {
      const response = await axios.post(
        "https://openaiservices-dfamawfaeacmhhax.canadacentral-01.azurewebsites.net/upload",
        formData
      );
      const extractedData = response.data;
      const items = extractedData["Invoice Line Items"];
      const totalAmount = items.reduce((sum, item) => {
        return sum + parseFloat(item.Amount.replace(/,/g, "")); // remove commas, then convert
      }, 0);
      setTotalAmount((prev) => prev + totalAmount);
      extractedData["totalAmount"] = totalAmount;

      setInvoices((prev) =>
        prev.map((inv) =>
          inv.id === invoiceId
            ? { ...inv, status: "processed", extractedData }
            : inv
        )
      );
    } catch (error) {
      console.error("Error extracting text:", error);
    }
  };

  const removeInvoice = (invoiceId) => {
    setInvoices((prev) => prev.filter((inv) => inv.id !== invoiceId));
    
  };

  // Navigation functions
  const goToStep = (step) => {
    setCurrentStep(step);
  };

  const canProceedStep1 = claimData.data && !claimData.isProcessing;
  const canProceedStep2 =
    invoices.length > 0 && invoices.every((inv) => inv.status === "processed");

  // Summary calculations
  const processedInvoices = invoices.filter(
    (inv) => inv.status === "processed"
  );
  // const totalAmount = processedInvoices.reduce((sum, item) => {
  // return sum + parseFloat(item.Amount.replace(/,/g, "")); // remove commas, then convert
  //}, 0);

  // Submit functions
  const downloadSummary = () => {
    const summaryData = generateSummaryReport();
    const blob = new Blob([summaryData], { type: "text/plain" });
    const url = URL.createObjectURL(blob);

    const a = document.createElement("a");
    a.href = url;
    a.download = `claim_summary_${claimData.claimNumber}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const generateSummaryReport = () => {
    return `
INSURANCE CLAIM SUMMARY REPORT
==============================

CLAIM INFORMATION:
- Claim Number: ${claimData.claimNumber}
- Policy Holder: ${claimData.policyHolder}
- Policy Number: ${claimData.policyNumber}
- Service Date: ${claimData.serviceDate}
- Submission Date: ${claimData.submissionDate}
- Claim Type: ${claimData.claimType}

INVOICE SUMMARY:
- Total Invoices: ${invoices.length}
- Total Amount: $${totalAmount.toFixed(2)}
- Processing Status: Complete

INVOICE BREAKDOWN:
${invoices
  .map((inv, index) => {
    const data = inv.extractedData;
    return `${index + 1}. ${inv.name}
   Provider: ${data?.provider || "Unknown"}
   Service: ${data?.service || "N/A"}
   Amount: $${data?.amount?.toFixed(2) || "0.00"}
   Date: ${data?.serviceDate || "N/A"}`;
  })
  .join("\n\n")}

Generated on: ${new Date().toLocaleString()}
    `.trim();
  };

  const submitClaim = () => {
    const reference = "CLM-" + Date.now().toString(36).toUpperCase();
    setClaimReference(reference);
    setShowModal(true);
  };

  // Step indicator component
  const StepIndicator = ({ step, currentStep, subtitle }) => {
    const isCompleted = step < currentStep;
    const isCurrent = step === currentStep;

    return (
      <li className="flex items-center">
        <div className="flex items-center">
          <div
            className={`flex items-center justify-center w-10 h-10 rounded-full font-semibold text-sm ${
              isCompleted
                ? "bg-green-500 text-white"
                : isCurrent
                ? "bg-blue-600 text-white"
                : "bg-gray-100 text-gray-600"
            }`}
          >
            {isCompleted ? <i className="fas fa-check"></i> : step}
          </div>
          <div className="ml-4">
            <p
              className={`text-sm font-medium ${
                isCurrent
                  ? "text-white"
                  : isCompleted
                  ? "text-black"
                  : "text-gray-400"
              }`}
            >
              Step {step}
            </p>
            <p
              className={`text-sm ${
                isCurrent
                  ? "text-white"
                  : isCompleted
                  ? "text-black"
                  : "text-gray-400"
              }`}
            >
              {subtitle}
            </p>
          </div>
        </div>
        {step < 3 && (
          <div className="hidden sm:block ml-8 w-24 h-0.5 bg-gray-200">
            <div
              className="h-full bg-blue-600 transition-all duration-300"
              style={{ width: isCompleted ? "100%" : "0%" }}
            ></div>
          </div>
        )}
      </li>
    );
  };

  console.log(invoices);

  return (
    <div
      style={{
        fontFamily:
          "'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Oxygen, Ubuntu, Cantarell, sans-serif",
        background: "linear-gradient(135deg, #667eea 0%, #764ba2 100%)",
        minHeight: "100vh",
      }}
    >
      <link
        href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700&display=swap"
        rel="stylesheet"
      />
      <link
        rel="stylesheet"
        href="https://cdn.jsdelivr.net/npm/@fortawesome/fontawesome-free@6.4.0/css/all.min.css"
      />

      {/* Header */}
      <header className="bg-white shadow-lg border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <i className="fas fa-file-medical text-blue-600 text-2xl"></i>
              <h1 className="text-2xl font-bold text-gray-900">
                Insurance Claim Management
              </h1>
            </div>
            <div className="text-sm text-gray-600">
              <span className="bg-blue-100 text-blue-800 px-3 py-1 rounded-full">
                v1.0
              </span>
            </div>
          </div>
        </div>
      </header>

      {/* Main Container */}
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Progress Steps */}
        <div className="mb-8">
          <nav aria-label="Progress">
            <ol className="flex items-center justify-center space-x-8">
              <StepIndicator
                step={1}
                currentStep={currentStep}
                subtitle="Upload Claim PDF"
              />
              <StepIndicator
                step={2}
                currentStep={currentStep}
                subtitle="Select Medical Invoices"
              />
              <StepIndicator
                step={3}
                currentStep={currentStep}
                subtitle="Claim Summary"
              />
            </ol>
          </nav>
        </div>

        {/* Step Content Container */}
        <div className="bg-white rounded-xl shadow-lg overflow-hidden">
          {/* Step 1: Upload Claim PDF */}
          {currentStep === 1 && (
            <div className="p-8">
              <div className="text-center mb-8">
                <i className="fas fa-file-pdf text-6xl text-red-500 mb-4"></i>
                <h2 className="text-3xl font-bold text-gray-900 mb-2">
                  Upload Claim Details
                </h2>
                <p className="text-gray-600 max-w-2xl mx-auto">
                  Please upload your insurance claim PDF document. We'll extract
                  the basic claim information to get started with your claim
                  processing.
                </p>
              </div>

              <div className="max-w-2xl mx-auto">
                {/* File Upload Area */}
                <div className="border-2 border-dashed border-gray-300 rounded-lg p-8 text-center hover:border-blue-500 transition-colors duration-200">
                  <input
                    type="file"
                    ref={claimInputRef}
                    accept=".pdf"
                    className="hidden"
                    onChange={handleClaimFileUpload}
                  />
                  <div
                    className="cursor-pointer"
                    onClick={() => claimInputRef.current?.click()}
                  >
                    <i className="fas fa-cloud-upload-alt text-4xl text-gray-400 mb-4"></i>
                    <p className="text-lg font-medium text-gray-700 mb-2">
                      Click to upload your claim PDF
                    </p>
                    <p className="text-sm text-gray-500">
                      or drag and drop your file here
                    </p>
                    <p className="text-xs text-gray-400 mt-2">
                      Supported format: PDF (Max size: 10MB)
                    </p>
                  </div>
                </div>

                {/* File Preview */}
                {claimData.fileName && (
                  <div className="mt-6 p-4 bg-gray-50 rounded-lg">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-3">
                        <i className="fas fa-file-pdf text-red-500 text-2xl"></i>
                        <div>
                          <p className="font-medium text-gray-900">
                            {claimData.fileName}
                          </p>
                          <p className="text-sm text-gray-500">
                            {formatFileSize(claimData.fileSize)}
                          </p>
                        </div>
                      </div>
                      <button
                        onClick={removeClaimFile}
                        className="text-red-500 hover:text-red-700"
                      >
                        <i className="fas fa-times"></i>
                      </button>
                    </div>
                    <div className="mt-3">
                      <div className="bg-white p-3 rounded border">
                        <h4 className="font-medium text-gray-900 mb-2">
                          Extracted Information Preview:
                        </h4>
                        <div className="text-sm text-gray-600">
                          {claimData.isProcessing ? (
                            <p className="text-blue-500 font-medium">
                              Extracting...
                            </p>
                          ) : (
                            <div className="overflow-x-auto w-full">
                              <table className="min-w-full border border-gray-300 rounded-lg text-sm">
                                <tbody>
                                  {Object.entries(claimData.data || {}).map(
                                    ([key, value]) => (
                                      <tr
                                        key={key}
                                        className="border-b hover:bg-gray-50 transition-colors"
                                      >
                                        <td className="px-4 py-2 font-semibold text-gray-700">
                                          {key}
                                        </td>
                                        <td className="px-4 py-2 text-gray-600">
                                          {String(value)}
                                        </td>
                                      </tr>
                                    )
                                  )}
                                </tbody>
                              </table>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* Navigation */}
                <div className="flex justify-end mt-8">
                  <button
                    onClick={() => goToStep(2)}
                    disabled={!canProceedStep1}
                    className="bg-blue-600 text-white px-6 py-3 rounded-lg font-medium hover:bg-blue-700 transition-colors duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    Next: Select Medical Invoices
                    <i className="fas fa-arrow-right ml-2"></i>
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Step 2: Select Medical Invoices */}
          {currentStep === 2 && (
            <div className="p-8">
              <div className="text-center mb-8">
                <i className="fas fa-file-invoice-dollar text-6xl text-green-500 mb-4"></i>
                <h2 className="text-3xl font-bold text-gray-900 mb-2">
                  Select Medical Invoices
                </h2>
                <p className="text-gray-600 max-w-2xl mx-auto">
                  Upload all medical invoices related to this claim. We'll
                  extract the details and match them with your claim
                  information.
                </p>
              </div>

              <div className="max-w-4xl mx-auto">
                {/* Multiple File Upload Area */}
                <div className="border-2 border-dashed border-gray-300 rounded-lg p-8 text-center hover:border-green-500 transition-colors duration-200 mb-6">
                  <input
                    type="file"
                    ref={invoiceInputRef}
                    multiple
                    accept=".pdf,.jpg,.jpeg,.png"
                    className="hidden"
                    onChange={handleInvoiceUpload}
                  />
                  <div
                    className="cursor-pointer"
                    onClick={() => invoiceInputRef.current?.click()}
                  >
                    <i className="fas fa-file-upload text-4xl text-gray-400 mb-4"></i>
                    <p className="text-lg font-medium text-gray-700 mb-2">
                      Upload Medical Invoices
                    </p>
                    <p className="text-sm text-gray-500">
                      Select multiple files or drag and drop here
                    </p>
                    <p className="text-xs text-gray-400 mt-2">
                      Supported formats: PDF, JPG, PNG (Max size: 5MB per file)
                    </p>
                  </div>
                </div>

                {/* Uploaded Invoices List */}
                <div className="space-y-4 mb-8">
                  {invoices.map((invoice) => (
                    <div
                      key={invoice.id}
                      className={`p-4 rounded-lg border transition-all duration-300 hover:shadow-lg ${
                        invoice.status === "processing"
                          ? "bg-blue-50 border-blue-200"
                          : invoice.status === "processed"
                          ? "bg-green-50 border-green-200"
                          : "bg-gray-50 border-gray-200"
                      }`}
                    >
                      <div className="flex items-center justify-between mb-3">
                        <div className="flex items-center space-x-3">
                          <i
                            className={`fas ${getFileIcon(
                              invoice.file.type
                            )} text-2xl text-gray-600`}
                          ></i>
                          <div>
                            <p className="font-medium text-gray-900">
                              {invoice.name}
                            </p>
                            <p className="text-sm text-gray-500">
                              {formatFileSize(invoice.size)}
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center space-x-2">
                          <span
                            className={`px-2 py-1 rounded-full text-xs font-semibold ${
                              invoice.status === "processing"
                                ? "bg-blue-100 text-blue-800"
                                : "bg-green-100 text-green-800"
                            }`}
                          >
                            {invoice.status === "processing"
                              ? "Processing"
                              : "Processed"}
                          </span>
                          <button
                            onClick={() => removeInvoice(invoice.id)}
                            className="text-red-500 hover:text-red-700 transition-colors duration-200"
                          >
                            <i className="fas fa-times"></i>
                          </button>
                        </div>
                      </div>
                      <div className="bg-white p-3 rounded border">
                        {invoice.status === "processing" ? (
                          <div className="flex items-center space-x-2 text-sm text-gray-600">
                            <div className="w-4 h-4 border-2 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
                            <span>Extracting invoice data...</span>
                          </div>
                        ) : (
                          <div className="grid grid-cols-2 gap-2 text-sm">
                            <div>
                              <strong>Acknowledgement Number:</strong>{" "}
                              {invoice.extractedData["AK no"]}
                            </div>
                            <div>
                              <strong>Invoice Number:</strong> $
                              {invoice.extractedData["Invoice Number"]}
                            </div>
                            <div>
                              <strong>Amount:</strong> ₹{" "}
                              {invoice.extractedData["totalAmount"]}
                            </div>
                            <div>
                              <strong>Date:</strong>{" "}
                              {invoice.extractedData["Invoice Dt"]}
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>

                {/* Invoice Summary */}
                {invoices.length > 0 && (
                  <div className="bg-blue-50 p-6 rounded-lg mb-6">
                    <h3 className="text-lg font-semibold text-blue-900 mb-4">
                      Invoices Summary
                    </h3>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-center">
                      <div className="bg-white p-4 rounded-lg">
                        <p className="text-2xl font-bold text-blue-600">
                          {invoices.length}
                        </p>
                        <p className="text-sm text-gray-600">Total Invoices</p>
                      </div>
                      <div className="bg-white p-4 rounded-lg">
                        <p className="text-2xl font-bold text-green-600">
                          ${totalAmount.toFixed(2)}
                        </p>
                        <p className="text-sm text-gray-600">Total Amount</p>
                      </div>
                      <div className="bg-white p-4 rounded-lg">
                        <p className="text-2xl font-bold text-purple-600">
                          {processedInvoices.length}
                        </p>
                        <p className="text-sm text-gray-600">Processed</p>
                      </div>
                    </div>
                  </div>
                )}

                {/* Navigation */}
                <div className="flex justify-between">
                  <button
                    onClick={() => goToStep(1)}
                    className="bg-gray-600 text-white px-6 py-3 rounded-lg font-medium hover:bg-gray-700 transition-colors duration-200"
                  >
                    <i className="fas fa-arrow-left mr-2"></i>
                    Back to Claim Upload
                  </button>
                  <button
                    onClick={() => goToStep(3)}
                    disabled={!canProceedStep2}
                    className="bg-green-600 text-white px-6 py-3 rounded-lg font-medium hover:bg-green-700 transition-colors duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    Generate Claim Summary
                    <i className="fas fa-arrow-right ml-2"></i>
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Step 3: Claim Summary */}
          {currentStep === 3 && (
            <div className="p-8">
              <div className="text-center mb-8">
                <i className="fas fa-file-contract text-6xl text-purple-500 mb-4"></i>
                <h2 className="text-3xl font-bold text-gray-900 mb-2">
                  Claim Summary
                </h2>
                <p className="text-gray-600 max-w-2xl mx-auto">
                  Review your complete claim summary with all extracted details
                  from your claim document and medical invoices.
                </p>
              </div>

              <div className="max-w-6xl mx-auto">
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                  {/* Claim Information */}
                  <div className="bg-gray-50 p-6 rounded-lg">
                    <h3 className="text-xl font-semibold text-gray-900 mb-4 flex items-center">
                      <i className="fas fa-file-medical mr-2 text-blue-500"></i>
                      Claim Information
                    </h3>
                    <div className="space-y-2">
                      <div className="flex justify-between">
                        <span className="text-gray-600">Claim Number:</span>
                        <span className="font-medium">
                          {claimData.claimNumber}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-600">Policy Holder:</span>
                        <span className="font-medium">
                          {claimData.policyHolder}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-600">Policy Number:</span>
                        <span className="font-medium">
                          {claimData.policyNumber}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-600">Service Date:</span>
                        <span className="font-medium">
                          {claimData.serviceDate}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-600">Submission Date:</span>
                        <span className="font-medium">
                          {claimData.submissionDate}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-600">Claim Type:</span>
                        <span className="font-medium">
                          {claimData.claimType}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Invoice Summary */}
                  <div className="bg-gray-50 p-6 rounded-lg">
                    <h3 className="text-xl font-semibold text-gray-900 mb-4 flex items-center">
                      <i className="fas fa-receipt mr-2 text-green-500"></i>
                      Invoice Summary
                    </h3>
                    <div className="space-y-2">
                      <div className="flex justify-between">
                        <span className="text-gray-600">Total Invoices:</span>
                        <span className="font-medium">{invoices.length}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-600">Total Amount:</span>
                        <span className="font-medium text-green-600 text-lg">
                          ${totalAmount.toFixed(2)}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-600">
                          Processing Status:
                        </span>
                        <span className="font-medium text-green-600">
                          Complete
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-600">
                          Estimated Approval:
                        </span>
                        <span className="font-medium">5-7 business days</span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Detailed Invoice Breakdown */}
                <div className="mt-8 bg-white border rounded-lg overflow-hidden">
                  <div className="px-6 py-4 bg-gray-50 border-b">
                    <h3 className="text-lg font-semibold text-gray-900">
                      Detailed Invoice Breakdown
                    </h3>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="min-w-full divide-y divide-gray-200">
                      <thead className="bg-gray-50">
                        <tr>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                            Invoice
                          </th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                            Provider
                          </th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                            Service Date
                          </th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                            Amount
                          </th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                            Status
                          </th>
                        </tr>
                      </thead>
                      <tbody className="bg-white divide-y divide-gray-200">
                        {invoices.map((invoice) => (
                          <tr
                            key={invoice.id}
                            className="hover:bg-gray-50 transition-colors duration-200"
                          >
                            <td className="px-6 py-4 whitespace-nowrap">
                              <div className="flex items-center">
                                <i
                                  className={`fas ${getFileIcon(
                                    invoice.file.type
                                  )} text-gray-400 mr-3`}
                                ></i>
                                <div>
                                  <div className="text-sm font-medium text-gray-900">
                                    {invoice.name}
                                  </div>
                                  <div className="text-sm text-gray-500">
                                    {invoice.extractedData?.invoiceNumber}
                                  </div>
                                </div>
                              </div>
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap">
                              <div className="text-sm text-gray-900">
                                {invoice.extractedData?.provider}
                              </div>
                              <div className="text-sm text-gray-500">
                                {invoice.extractedData?.service}
                              </div>
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                              {invoice.extractedData?.serviceDate}
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                              ${invoice.extractedData?.amount?.toFixed(2)}
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap">
                              <span className="px-2 py-1 rounded-full text-xs font-semibold bg-green-100 text-green-800">
                                Processed
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* Action Buttons */}
                <div className="flex flex-col md:flex-row justify-between mt-8 space-y-4 md:space-y-0">
                  <button
                    onClick={() => goToStep(2)}
                    className="bg-gray-600 text-white px-6 py-3 rounded-lg font-medium hover:bg-gray-700 transition-colors duration-200"
                  >
                    <i className="fas fa-arrow-left mr-2"></i>
                    Back to Invoices
                  </button>
                  <div className="flex flex-col md:flex-row space-y-2 md:space-y-0 md:space-x-4">
                    <button
                      onClick={downloadSummary}
                      className="bg-blue-600 text-white px-6 py-3 rounded-lg font-medium hover:bg-blue-700 transition-colors duration-200"
                    >
                      <i className="fas fa-download mr-2"></i>
                      Download Summary
                    </button>
                    <button
                      onClick={submitClaim}
                      className="bg-green-600 text-white px-6 py-3 rounded-lg font-medium hover:bg-green-700 transition-colors duration-200"
                    >
                      <i className="fas fa-paper-plane mr-2"></i>
                      Submit Claim
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Success Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50">
          <div className="relative top-20 mx-auto p-5 border w-96 shadow-lg rounded-md bg-white">
            <div className="mt-3 text-center">
              <div className="mx-auto flex items-center justify-center h-12 w-12 rounded-full bg-green-100">
                <i className="fas fa-check text-green-600 text-xl"></i>
              </div>
              <h3 className="text-lg leading-6 font-medium text-gray-900 mt-4">
                Claim Submitted Successfully!
              </h3>
              <div className="mt-2 px-7 py-3">
                <p className="text-sm text-gray-500">
                  Your claim has been submitted for processing. You will receive
                  a confirmation email shortly.
                </p>
                <p className="text-sm font-medium text-blue-600 mt-2">
                  Claim Reference: <span>{claimReference}</span>
                </p>
              </div>
              <div className="items-center px-4 py-3">
                <button
                  onClick={() => setShowModal(false)}
                  className="px-4 py-2 bg-green-500 text-white text-base font-medium rounded-md w-full shadow-sm hover:bg-green-600 focus:outline-none focus:ring-2 focus:ring-green-300 transition-colors duration-200"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default InsuranceClaimManager;
