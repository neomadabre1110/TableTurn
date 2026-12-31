const BASE_URL = "http://localhost:5000";

const orderPayload = {
  outletId: "tableturn-test-outlet",
  source: "COUNTER",
  pricingType: "OWN_SITE",
  items: [
    {
      menuItemId: "cmybvn3oj00017koq9f0533zj",
      quantity: 1
    }
  ]
};

async function main() {
  console.log("Sending 5 concurrent order requests...");

  const responses = await Promise.all(
    Array.from({ length: 5 }, () =>
      fetch(`${BASE_URL}/api/orders`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify(orderPayload)
      })
    )
  );

  const results = await Promise.all(
    responses.map(async (response) => ({
      status: response.status,
      body: await response.json()
    }))
  );

  const failures = results.filter(
    result => result.status !== 201
  );

  if (failures.length > 0) {
    console.error("Some orders failed:", failures);
    process.exitCode = 1;
    return;
  }

  console.log("All 5 orders created successfully.");

  const recoveryResponse = await fetch(
    `${BASE_URL}/api/orders/recover-updates?after=3&limit=50`
  );

  const recovery = await recoveryResponse.json();

  console.log("Recovered event sequences:");

  const sequences = recovery.updates.map(
    update => update.sequence
  );

  console.log(sequences);

  const expected = [4, 5, 6, 7, 8];

  if (JSON.stringify(sequences) === JSON.stringify(expected)) {
    console.log("PASS: Unique, sequential event numbers.");
  } else {
    console.error("CHECK: Unexpected sequences.", {
      expected,
      actual: sequences
    });
    process.exitCode = 1;
  }
}

main().catch(error => {
  console.error(error);
  process.exitCode = 1;
});