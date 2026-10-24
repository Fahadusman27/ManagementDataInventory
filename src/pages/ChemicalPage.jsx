import StockBarangPage from "./StockBarangPage";

export default function ChemicalPage() {
  return (
    <StockBarangPage
      title="Chemical"
      tipe="K"
      defaultUnit="ton"
      showTop5={true}
      showUsagePie={false}
      showDeptUsage={true}
    />
  );
}