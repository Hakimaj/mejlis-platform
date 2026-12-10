export interface ZakatInputs {
  cash: number;
  bank: number;
  goldGrams: number;
  goldPricePerGram: number;
  silverGrams: number;
  silverPricePerGram: number;
  inventory: number;
  moneyOwed: number;
  investments: number;
  debts: number;
}

export function calculateZakat(input: ZakatInputs, nisabValue: number) {
  const wealth =
    input.cash +
    input.bank +
    input.goldGrams * input.goldPricePerGram +
    input.silverGrams * input.silverPricePerGram +
    input.inventory +
    input.moneyOwed +
    input.investments;
  const netZakatable = Math.max(0, wealth - input.debts);
  const zakat = netZakatable >= nisabValue ? netZakatable * 0.025 : 0;
  return { wealth, netZakatable, nisabValue, aboveNisab: netZakatable >= nisabValue, zakat };
}
