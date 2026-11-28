import StockBarangPage from "./StockBarangPage";

export default function RawMaterialPage() {
  return (
    <StockBarangPage
      title="Bahan Baku"
      tipe="B"
      defaultUnit="ton"
      showTop5={true}
      showUsagePie={false}
      showDeptUsage={true}
    />
  );
}