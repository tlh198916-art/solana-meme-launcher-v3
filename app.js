// ===== PLATFORM SETTINGS =====
const TREASURY_WALLET = "G5LGodJM2QYhd9YthPvxTgRtkypXS7r722wdF5CQTXJ2";
const LAUNCH_FEE_SOL = 0.05;
const NETWORK = "devnet"; // Change to "mainnet-beta" after testing.
// ===============================

const {
  Connection,
  PublicKey,
  SystemProgram,
  Transaction,
  Keypair,
  LAMPORTS_PER_SOL,
  clusterApiUrl
} = solanaWeb3;

const {
  TOKEN_PROGRAM_ID,
  MINT_SIZE,
  getMinimumBalanceForRentExemptMint,
  createInitializeMintInstruction,
  getAssociatedTokenAddress,
  createAssociatedTokenAccountInstruction,
  createMintToInstruction
} = splToken;

const connection = new Connection(
  clusterApiUrl(NETWORK),
  "confirmed"
);

let wallet = null;

const $ = (id) => document.getElementById(id);

$("fee").textContent = LAUNCH_FEE_SOL + " SOL";

$("treasury").textContent =
  TREASURY_WALLET.startsWith("REPLACE_")
    ? "Not configured"
    : TREASURY_WALLET;

$("name").oninput = (e) => {
  $("pname").textContent = e.target.value || "Your Token";
};

$("symbol").oninput = (e) => {
  $("psymbol").textContent =
    "$" + (e.target.value || "TICKER").toUpperCase();
};

$("connect").onclick = async () => {
  try {
    if (!window.solana?.isPhantom) {
      return status(
        "Phantom wallet not found. Install Phantom, then reopen this site."
      );
    }

    const r = await window.solana.connect();
    wallet = r.publicKey;

    const address = wallet.toBase58();

    $("connect").textContent =
      address.slice(0, 4) + "..." + address.slice(-4);

    status("Wallet connected.");
  } catch (e) {
    status(e.message || String(e));
  }
};

function status(x) {
  $("status").classList.remove("hide");
  $("status").textContent = x;
}

function result(x) {
  $("result").classList.remove("hide");
  $("result").innerHTML = x;
}

$("form").onsubmit = async (e) => {
  e.preventDefault();

  try {
    if (!wallet) {
      await $("connect").onclick();
    }

    if (!wallet) return;

    if (TREASURY_WALLET.startsWith("REPLACE_")) {
      return status(
        "Configure TREASURY_WALLET in app.js first."
      );
    }

    const name = $("name").value.trim();
    const symbol = $("symbol").value.trim().toUpperCase();

    const supply = BigInt($("supply").value);
    const decimals = Number($("decimals").value);

    if (
      !name ||
      !symbol ||
      supply < 1n ||
      decimals < 0 ||
      decimals > 9
    ) {
      throw new Error("Please check your token fields.");
    }

    // Validate treasury wallet before building the transaction
    const treasuryPublicKey = new PublicKey(TREASURY_WALLET);

    // Create new mint keypair
    const mint = Keypair.generate();

    // Get rent required for the mint account
    const rent =
      await getMinimumBalanceForRentExemptMint(connection);

    // Get user's associated token account
    const ata = await getAssociatedTokenAddress(
      mint.publicKey,
      wallet
    );

    // Convert supply to base units
    const rawSupply =
      supply * (10n ** BigInt(decimals));

    // Build transaction
    const tx = new Transaction().add(

      // Create mint account
      SystemProgram.createAccount({
        fromPubkey: wallet,
        newAccountPubkey: mint.publicKey,
        space: MINT_SIZE,
        lamports: rent,
        programId: TOKEN_PROGRAM_ID
      }),

      // Initialize mint
      createInitializeMintInstruction(
        mint.publicKey,
        decimals,
        wallet,
        wallet,
        TOKEN_PROGRAM_ID
      ),

      // Create associated token account
      createAssociatedTokenAccountInstruction(
        wallet,
        ata,
        wallet,
        mint.publicKey
      ),

      // Mint tokens to creator
      createMintToInstruction(
        mint.publicKey,
        ata,
        wallet,
        rawSupply,
        [],
        TOKEN_PROGRAM_ID
      ),

      // Platform launch fee
      SystemProgram.transfer({
        fromPubkey: wallet,
        toPubkey: treasuryPublicKey,
        lamports: Math.round(
          LAUNCH_FEE_SOL * LAMPORTS_PER_SOL
        )
      })
    );

    tx.feePayer = wallet;

    const { blockhash } =
      await connection.getLatestBlockhash("confirmed");

    tx.recentBlockhash = blockhash;

    // Sign mint account
    tx.partialSign(mint);

    status(
      "Review the wallet popup. The transaction includes the token creation and platform fee."
    );

    // Ask Phantom to sign
    const signed =
      await window.solana.signTransaction(tx);

    // Send transaction
    const sig =
      await connection.sendRawTransaction(
        signed.serialize()
      );

    // Confirm transaction
    await connection.confirmTransaction(
      sig,
      "confirmed"
    );

    const mintAddr = mint.publicKey.toBase58();

    // FIXED Explorer URL
    const explorer =
      `https://explorer.solana.com/address/${mintAddr}?cluster=${NETWORK}`;

    result(`
      <strong> Token launched</strong><br><br>

      <b>${name} ($${symbol})</b><br>

      Mint:
      <code>${mintAddr}</code><br>

      Supply:
      ${supply.toString()}<br>

      Platform fee:
      ${LAUNCH_FEE_SOL} SOL<br><br>

      <a
        href="${explorer}"
        target="_blank"
        rel="noopener noreferrer"
      >
        View mint on Solana Explorer 
      </a>
    `);

    status(
      "Transaction confirmed. Keep your mint address safe."
    );

  } catch (e) {
    console.error(e);

    status(
      "Launch failed: " +
      (e?.message || String(e))
    );
  }
};