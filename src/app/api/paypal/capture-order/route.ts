import { NextRequest, NextResponse } from "next/server";

const TRANSACTION_PROCESS = `
  mutation TransactionProcess(
    $id: ID!
    $data: JSON
  ) {
    transactionProcess(
      id: $id
      data: $data
    ) {
      transaction {
        id
        actions
        chargedAmount {
          amount
          currency
        }
      }
      transactionEvent {
        pspReference
        message
        type
      }
      data
      errors {
        field
        message
        code
      }
    }
  }
`;

const CHECKOUT_COMPLETE = `
  mutation CheckoutComplete($checkoutId: ID!) {
    checkoutComplete(checkoutId: $checkoutId) {
      order {
        id
        number
        total {
          gross {
            amount
            currency
          }
        }
      }
      errors {
        field
        message
        code
      }
    }
  }
`;

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { checkoutId, orderId, transactionId } = body;

    console.log("💰 Capturing PayPal order:", { checkoutId, orderId, transactionId });

    if (!checkoutId || !orderId) {
      return NextResponse.json(
        { error: "Missing required fields: checkoutId, orderId" },
        { status: 400 }
      );
    }

    // If no transactionId provided, we'll try to use checkoutId
    const txnId = transactionId || checkoutId;

    // Get Saleor API URL
    const apiUrl = process.env.NEXT_PUBLIC_API_URL;
    if (!apiUrl) {
      throw new Error("NEXT_PUBLIC_API_URL is not configured");
    }

    // Get auth token from request cookies
    const token = request.cookies.get("token")?.value;

    const headers: Record<string, string> = {
      "Content-Type": "application/json",
    };

    if (token) {
      headers["Authorization"] = `JWT ${token}`;
    }

    // Step 1: Process the transaction with PayPal order ID
    console.log("🔄 Processing transaction with PayPal order ID...");
    const processResponse = await fetch(apiUrl, {
      method: "POST",
      headers,
      body: JSON.stringify({
        query: TRANSACTION_PROCESS,
        variables: {
          id: txnId,
          data: {
            paypalOrderId: orderId,
          },
        },
      }),
    });

    if (!processResponse.ok) {
      console.error("❌ Transaction process request failed:", processResponse.status, processResponse.statusText);
      const errorText = await processResponse.text();
      console.error("❌ Response body:", errorText);
      throw new Error(`Transaction process request failed: ${processResponse.status}`);
    }

    const processResult = await processResponse.json();
    console.log("📥 Transaction process response:", JSON.stringify(processResult, null, 2));

    const processData = processResult.data;
    const processErrors = processResult.errors;

    if (processErrors || processData?.transactionProcess?.errors?.length > 0) {
      const errorMessage =
        processData?.transactionProcess?.errors?.[0]?.message ||
        processErrors?.[0]?.message ||
        "Failed to process transaction";

      console.error("❌ Transaction process error:", errorMessage);

      return NextResponse.json({ error: errorMessage }, { status: 400 });
    }

    const transactionEvent = processData?.transactionProcess?.transactionEvent;
    const eventType = transactionEvent?.type;

    console.log("✅ Transaction processed successfully:", {
      eventType,
      pspReference: transactionEvent?.pspReference,
      message: transactionEvent?.message,
    });

    // Check if payment was successful
    if (eventType && !eventType.includes("SUCCESS")) {
      console.warn("⚠️ Transaction not successful:", eventType);
      if (eventType.includes("FAILURE")) {
        return NextResponse.json(
          { error: `Payment failed: ${transactionEvent?.message || "Unknown error"}` },
          { status: 400 }
        );
      }
    }

    // Step 2: Complete the checkout
    console.log("🔄 Completing checkout with fetch...");
    const completeResponse = await fetch(apiUrl, {
      method: "POST",
      headers,
      body: JSON.stringify({
        query: CHECKOUT_COMPLETE,
        variables: {
          checkoutId,
        },
      }),
    });

    if (!completeResponse.ok) {
      console.error("❌ Checkout complete request failed:", completeResponse.status, completeResponse.statusText);
      throw new Error(`Checkout complete request failed: ${completeResponse.status}`);
    }

    const completeResult = await completeResponse.json();
    console.log("📥 Checkout complete response:", JSON.stringify(completeResult, null, 2));

    const completeData = completeResult.data;
    const completeErrors = completeResult.errors;

    if (completeErrors || completeData?.checkoutComplete?.errors?.length > 0) {
      const errorMessage =
        completeData?.checkoutComplete?.errors?.[0]?.message ||
        completeErrors?.[0]?.message ||
        "Failed to complete checkout";

      console.error("❌ Checkout complete error:", errorMessage);

      return NextResponse.json({ error: errorMessage }, { status: 400 });
    }

    const order = completeData?.checkoutComplete?.order;

    if (!order) {
      console.error("❌ No order created");
      return NextResponse.json(
        { error: "Order was not created" },
        { status: 500 }
      );
    }

    console.log("✅ Checkout completed, order created:", order.number);

    return NextResponse.json({
      success: true,
      order: {
        id: order.id,
        number: order.number,
        total: order.total.gross.amount,
        currency: order.total.gross.currency,
      },
    });
  } catch (error) {
    console.error("❌ Error in capture-order API:", error);

    return NextResponse.json(
      {
        error: error instanceof Error ? error.message : "Internal server error",
      },
      { status: 500 }
    );
  }
}
