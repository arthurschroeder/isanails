import QRCode from "qrcode";

export type PixKeyType = "cpf" | "cnpj" | "email" | "phone" | "random";

export interface PixPayload {
  key: string;
  keyType: PixKeyType;
  amount: number;
  merchantName: string;
  merchantCity: string;
  txid: string;
  description?: string;
}

function formatPixKey(key: string, type: PixKeyType): string {
  switch (type) {
    case "phone":
      return key.replace(/\D/g, "").replace(/^55/, "").replace(/^/, "+55");
    case "cpf":
    case "cnpj":
      return key.replace(/\D/g, "");
    default:
      return key.trim();
  }
}

function emvField(id: string, value: string): string {
  const length = value.length.toString().padStart(2, "0");
  return `${id}${length}${value}`;
}

function crc16Ccitt(payload: string): string {
  let crc = 0xffff;
  for (let i = 0; i < payload.length; i++) {
    crc ^= payload.charCodeAt(i) << 8;
    for (let j = 0; j < 8; j++) {
      crc = crc & 0x8000 ? (crc << 1) ^ 0x1021 : crc << 1;
    }
  }
  crc &= 0xffff;
  return crc.toString(16).toUpperCase().padStart(4, "0");
}

export function generatePixPayload(params: PixPayload): string {
  const { key, keyType, amount, merchantName, merchantCity, txid, description } = params;

  const formattedKey = formatPixKey(key, keyType);
  const formattedName = merchantName.substring(0, 25);
  const formattedCity = merchantCity.substring(0, 15);
  const formattedTxid = (txid || "***").substring(0, 25);
  const formattedDescription = description ? description.substring(0, 40) : "";

  // Merchant Account Information - Pix
  const gui = emvField("00", "br.gov.bcb.pix");
  const keyField = emvField("01", formattedKey);
  const descriptionField = formattedDescription ? emvField("02", formattedDescription) : "";
  const merchantAccount = emvField("26", `${gui}${keyField}${descriptionField}`);

  const amountValue = amount.toFixed(2);

  const payload = [
    emvField("00", "01"), // Payload Format Indicator
    emvField("01", "12"), // Point of Initiation Method (static / reusable)
    merchantAccount,
    emvField("52", "0000"), // Merchant Category Code
    emvField("53", "986"), // Transaction Currency (BRL)
    emvField("54", amountValue), // Transaction Amount
    emvField("58", "BR"), // Country Code
    emvField("59", formattedName), // Merchant Name
    emvField("60", formattedCity), // Merchant City
    emvField("62", emvField("05", formattedTxid)), // Additional Data Field Template (TXID)
    "6304", // CRC placeholder
  ].join("");

  const crc = crc16Ccitt(payload);
  return `${payload}${crc}`;
}

export async function generatePixQrCode(payload: string): Promise<string> {
  return QRCode.toDataURL(payload, {
    width: 512,
    margin: 2,
    color: {
      dark: "#8B3A5B",
      light: "#FFFFFF",
    },
  });
}

export function formatCurrency(value: number): string {
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
  }).format(value);
}
