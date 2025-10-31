"use client";

import { useEffect, useRef, useState } from "react";
import { PaymentProcessingState } from "@/graphql/types/checkout";
import LoadingUI from "../reuseableUI/loadingUI";

// PayPal SDK Types
declare global {
  interface Window {
    paypal?: {
      Buttons: (config: PayPalButtonsConfig) => {
        render: (container: string) => Promise<void>;
      };
    };
  }
}

interface PayPalButtonsConfig {
  createOrder: () => Promise<string>;
  onApprove: (data: { orderID: string }) => Promise<void>;
  onError?: (err: Error) => void;
  onCancel?: () => void;
  style?: {
    layout?: "vertical" | "horizontal";
    color?: "gold" | "blue" | "silver" | "white" | "black";
    shape?: "rect" | "pill";
    label?: "paypal" | "checkout" | "buynow" | "pay";
    height?: number;
  };
}

interface PayPalPaymentProps {
  checkoutId: string;
  totalAmount: number;
  currency?: string;
  onSuccess: () => void;
  onError: (message: string) => void;
  setIsProcessingPayment: (state: PaymentProcessingState) => void;
  paypalClientId?: string;
  environment?: "sandbox" | "live";
  userEmail?: string;
  guestEmail?: string;
  termsAccepted?: boolean;
  termsData?: { page?: { isPublished: boolean } | null };
  onTermsModalOpen?: () => void;
  onTermsAcceptedChange?: (accepted: boolean) => void;
  questionsValid?: boolean;
}

export function PayPalPayment({
  checkoutId,
  totalAmount,
  currency = "USD",
  onSuccess,
  onError,
  setIsProcessingPayment,
  paypalClientId,
  environment = "sandbox",
  userEmail,
  guestEmail,
  termsAccepted = true,
  termsData,
  onTermsModalOpen,
  onTermsAcceptedChange,
  questionsValid = true,
}: PayPalPaymentProps) {
  const [sdkLoaded, setSdkLoaded] = useState(false);
  const [sdkError, setSdkError] = useState<string | null>(null);
  const paypalContainerRef = useRef<HTMLDivElement>(null);
  const buttonsRendered = useRef(false);

  console.log("🔍 DEBUG: PayPal Component Props:", {
    checkoutId,
    totalAmount,
    currency,
    paypalClientId,
    environment,
  });

  // Load PayPal SDK
  useEffect(() => {
    // Hardcoded PayPal credentials for partner integration
    const PAYPAL_CLIENT_ID = "BAALF8QSGa_eZez90mYvV70bNw9c_XBNcZoQa5FlOxH7iLY1jCkfdR35vu3-MXdbP9Zv049NlsLE5qHhOY";
    const PAYPAL_MERCHANT_ID = "N33QHXGJJKGAN";

    // Check if SDK already loaded
    if (window.paypal) {
      console.log("✅ PayPal SDK already loaded");
      setSdkLoaded(true);
      return;
    }

    console.log("📦 Loading PayPal SDK...", {
      clientId: PAYPAL_CLIENT_ID,
      merchantId: PAYPAL_MERCHANT_ID,
      currency,
    });

    // Create script element with merchant-id for partner integration
    const script = document.createElement("script");
    script.src = `https://www.paypal.com/sdk/js?client-id=${PAYPAL_CLIENT_ID}&merchant-id=${PAYPAL_MERCHANT_ID}&currency=${currency}&intent=capture&components=buttons`;
    script.async = true;
    script.setAttribute("data-partner-attribution-id", "bnCode");

    script.onload = () => {
      console.log("✅ PayPal SDK loaded successfully");
      setSdkLoaded(true);
    };

    script.onerror = () => {
      console.error("❌ Failed to load PayPal SDK");
      setSdkError("Failed to load PayPal payment system");
    };

    document.body.appendChild(script);

    return () => {
      // Cleanup script on unmount
      if (document.body.contains(script)) {
        document.body.removeChild(script);
      }
    };
  }, [currency]);

  // Render PayPal buttons
  useEffect(() => {
    if (!sdkLoaded || !window.paypal || buttonsRendered.current) {
      return;
    }

    if (!paypalContainerRef.current) {
      return;
    }

    console.log("🎨 Rendering PayPal buttons...");

    try {
      window.paypal
        .Buttons({
          createOrder: async () => {
            console.log("🔄 Creating PayPal order...");
            setIsProcessingPayment({
              isModalOpen: true,
              paymentProcessingLoading: true,
              error: false,
              success: false,
            });

            try {
              // Call Saleor's transaction initialize endpoint
              const response = await fetch("/api/paypal/create-order", {
                method: "POST",
                headers: {
                  "Content-Type": "application/json",
                },
                body: JSON.stringify({
                  checkoutId,
                  amount: totalAmount,
                  currency,
                }),
              });

              const data = await response.json();

              if (!response.ok || !data.orderId) {
                throw new Error(data.error || "Failed to create PayPal order");
              }

              console.log("✅ PayPal order created:", data.orderId);

              // Store transaction ID for later use
              if (data.transactionId) {
                sessionStorage.setItem(`paypal-txn-${checkoutId}`, data.transactionId);
              }

              return data.orderId;
            } catch (error) {
              console.error("❌ Error creating order:", error);
              setIsProcessingPayment({
                isModalOpen: false,
                paymentProcessingLoading: false,
                error: true,
                success: false,
              });
              if (error instanceof Error) {
                onError(`Failed to create PayPal order: ${error.message}`);
              } else {
                onError("Failed to create PayPal order");
              }
              throw error;
            }
          },

          onApprove: async (data) => {
            console.log("✅ PayPal payment approved:", data.orderID);
            setIsProcessingPayment({
              isModalOpen: true,
              paymentProcessingLoading: true,
              error: false,
              success: false,
            });

            try {
              // Get stored transaction ID if available
              const transactionId = sessionStorage.getItem(`paypal-txn-${checkoutId}`);

              // Capture/complete the payment
              const response = await fetch("/api/paypal/capture-order", {
                method: "POST",
                headers: {
                  "Content-Type": "application/json",
                },
                body: JSON.stringify({
                  checkoutId,
                  orderId: data.orderID,
                  transactionId,
                }),
              });

              const result = await response.json();

              if (!response.ok || result.error) {
                throw new Error(result.error || "Failed to capture payment");
              }

              console.log("✅ Payment captured successfully");
              setIsProcessingPayment({
                isModalOpen: false,
                paymentProcessingLoading: false,
                error: false,
                success: true,
              });

              onSuccess();
            } catch (error) {
              console.error("❌ Error capturing payment:", error);
              setIsProcessingPayment({
                isModalOpen: false,
                paymentProcessingLoading: false,
                error: true,
                success: false,
              });
              if (error instanceof Error) {
                onError(`Payment capture failed: ${error.message}`);
              } else {
                onError("Payment capture failed");
              }
            }
          },

          onError: (err) => {
            console.error("❌ PayPal error:", err);
            setIsProcessingPayment({
              isModalOpen: false,
              paymentProcessingLoading: false,
              error: true,
              success: false,
            });
            onError("PayPal payment error occurred");
          },

          onCancel: () => {
            console.log("⚠️ PayPal payment cancelled");
            setIsProcessingPayment({
              isModalOpen: false,
              paymentProcessingLoading: false,
              error: false,
              success: false,
            });
          },

          style: {
            layout: "vertical",
            color: "gold",
            shape: "rect",
            label: "paypal",
            height: 45,
          },
        })
        .render("#paypal-button-container")
        .then(() => {
          console.log("✅ PayPal buttons rendered");
          buttonsRendered.current = true;
        })
        .catch((err) => {
          console.error("❌ Error rendering PayPal buttons:", err);
          setSdkError("Failed to render PayPal buttons");
        });
    } catch (error) {
      console.error("❌ Error setting up PayPal buttons:", error);
      setSdkError("Failed to initialize PayPal buttons");
    }
  }, [
    sdkLoaded,
    checkoutId,
    totalAmount,
    currency,
    onSuccess,
    onError,
    setIsProcessingPayment,
  ]);

  // Show error if SDK failed to load
  if (sdkError) {
    return (
      <div className="bg-red-50 border border-red-200 rounded-md p-4">
        <p className="text-red-700 text-sm">{sdkError}</p>
        <p className="text-red-600 text-xs mt-2">
          Please refresh the page or contact support.
        </p>
      </div>
    );
  }

  // Show loading while SDK loads
  if (!sdkLoaded) {
    return (
      <div className="space-y-4">
        <LoadingUI className="h-32" />
        <p className="text-center text-sm text-[var(--color-secondary-600)]">
          Loading PayPal payment system...
        </p>
      </div>
    );
  }

  // Validation checks
  const hasEmail = userEmail || guestEmail;
  const needsTermsAcceptance = termsData?.page?.isPublished && !termsAccepted;
  const isDisabled = !questionsValid || needsTermsAcceptance || !hasEmail;

  return (
    <div className="space-y-6">
      {/* Terms and Conditions */}
      {termsData?.page?.isPublished && (
        <div className="flex items-start gap-2 w-full py-2">
          <input
            style={{ accentColor: "var(--color-primary-600)" }}
            type="checkbox"
            id="termsAcceptedPayPal"
            className="w-5 h-5 cursor-pointer mt-0.5"
            checked={termsAccepted}
            onChange={(e) => onTermsAcceptedChange?.(e.target.checked)}
          />
          <label
            htmlFor="termsAcceptedPayPal"
            style={{ color: "var(--color-secondary-600)" }}
            className="text-sm lg:text-base tracking-[-0.04px] cursor-pointer"
          >
            I agree to the{" "}
            <button
              type="button"
              onClick={onTermsModalOpen}
              className="font-semibold text-[var(--color-primary-600)] hover:underline focus:underline focus:outline-none"
            >
              Terms and Conditions
            </button>
          </label>
        </div>
      )}

      {/* Validation Messages */}
      {!hasEmail && (
        <div className="bg-yellow-50 border border-yellow-200 rounded-md p-3">
          <p className="text-yellow-700 text-sm">
            Please provide an email address to continue with payment.
          </p>
        </div>
      )}

      {!questionsValid && (
        <div className="bg-yellow-50 border border-yellow-200 rounded-md p-3">
          <p className="text-yellow-700 text-sm">
            Please complete all required questions below.
          </p>
        </div>
      )}

      {needsTermsAcceptance && (
        <div className="bg-yellow-50 border border-yellow-200 rounded-md p-3">
          <p className="text-yellow-700 text-sm">
            Please accept the Terms and Conditions to continue.
          </p>
        </div>
      )}

      {/* PayPal Buttons Container */}
      <div
        className={`transition-opacity ${isDisabled ? "opacity-50 pointer-events-none" : ""}`}
      >
        <div
          id="paypal-button-container"
          ref={paypalContainerRef}
          className="min-h-[50px]"
        />
      </div>

      {/* Info Message */}
      <div className="text-xs text-[var(--color-secondary-500)] text-center">
        You will be redirected to PayPal to complete your payment securely.
      </div>
    </div>
  );
}
