'use client';
import { useState, useCallback } from 'react';
import { PaymentProcessingState, KountConfigResponse } from '@/graphql/types/checkout';
import { SaleorNativePayment } from './saleorNativePayment';

interface PaymentGateway {
  id: string;
  name: string;
  config: Array<{
    field: string;
    value: string;
  }>;
}

interface TaxInfo {
  totalTax: number;
  shippingTax: number;
  subtotalNet: number;
  shippingNet: number;
  currency: string;
}

export default function PaymentStep({
  onBack: _onBack,
  totalAmount,
  checkoutId,
  onComplete,
  onStartPayment,
  isProcessingPayment: _isProcessingPayment,
  setIsProcessingPayment,
  availablePaymentGateways,
  kountConfig,
  selectedShippingId,
  userEmail,
  guestEmail,
  lineItems,
  billingAddress,
  shippingAddress,
  questionsValid = true,
  termsAccepted = true,
  termsData,
  onTermsModalOpen,
  onTermsAcceptedChange,
  taxInfo,
}: {
  onBack: () => void;
  totalAmount: number;
  checkoutId: string;
  onComplete: () => void;
  onStartPayment?: () => Promise<void> | void;
  isProcessingPayment: PaymentProcessingState;
  setIsProcessingPayment: (state: PaymentProcessingState) => void;
  availablePaymentGateways?: PaymentGateway[];
  kountConfig?: KountConfigResponse | null;
  selectedShippingId?: string;
  userEmail?: string;
  guestEmail?: string;
  questionsValid?: boolean;
  termsAccepted?: boolean;
  termsData?: { page?: { isPublished: boolean } | null };
  onTermsModalOpen?: () => void;
  onTermsAcceptedChange?: (accepted: boolean) => void;
  billingAddress?: {
    firstName: string;
    lastName: string;
    address: string;
    city: string;
    state: string;
    zipCode: string;
    country: string;
    phone?: string;
  };
  shippingAddress?: {
    firstName: string;
    lastName: string;
    address: string;
    city: string;
    state: string;
    zipCode: string;
    country: string;
    phone?: string;
  };
  lineItems?: Array<{
    id: string;
    name: string;
    price: number;
    quantity: number;
    category?: string;
    sku?: string;
  }>;
  taxInfo?: TaxInfo | null;
}) {
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' | 'info' } | null>(null);
  const [isCheckoutBlocked, setIsCheckoutBlocked] = useState(false);
  const [blockedMessage, setBlockedMessage] = useState('');

  const showToast = useCallback((message: string, type: 'success' | 'error' | 'info' = 'info') => {
    setToast({ message, type }); setTimeout(() => setToast(null), 3000);
  }, []);
  const handlePaymentSuccess = () => onComplete();
  const handlePaymentError = (message: string) => showToast(message, 'error');
  const handleCheckoutBlocked = useCallback((message: string) => {
    setIsCheckoutBlocked(true);
    setBlockedMessage(message);
  }, []);

  return (
    <div className="relative overflow-hidden">
      <div className="flex justify-between items-center mb-5">
        <h2 className="text-base font-secondary text-[var(--color-secondary-800)] font-semibold">PAYMENT METHOD</h2>
      </div>
      {toast && <div className={`mb-4 p-3 rounded-md ${toast.type === 'error' ? 'bg-red-100 text-red-700' : 'bg-green-100 text-green-700'}`}>{toast.message}</div>}
      
      {isCheckoutBlocked ? (
        <div className="bg-red-50 border border-red-200 rounded-md p-6 text-center">
          <div className="text-red-800 font-medium mb-2">
            Checkout Unavailable
          </div>
          <div className="text-red-700 text-sm">
            {blockedMessage}
          </div>
        </div>
      ) : (
        <SaleorNativePayment
          checkoutId={checkoutId}
          totalAmount={totalAmount}
          onSuccess={handlePaymentSuccess}
          onError={handlePaymentError}
          onCheckoutBlocked={handleCheckoutBlocked}
          setIsProcessingPayment={setIsProcessingPayment}
          availablePaymentGateways={availablePaymentGateways}
          kountConfig={kountConfig}
          onStartPayment={onStartPayment}
          selectedShippingId={selectedShippingId}
          userEmail={userEmail}
          guestEmail={guestEmail}
          lineItems={lineItems}
          billingAddress={billingAddress}
          shippingAddress={shippingAddress}
          questionsValid={questionsValid}
          termsAccepted={termsAccepted}
          termsData={termsData}
          onTermsModalOpen={onTermsModalOpen}
          onTermsAcceptedChange={onTermsAcceptedChange}
          taxInfo={taxInfo}
        />
      )}
    </div>
  );
}
