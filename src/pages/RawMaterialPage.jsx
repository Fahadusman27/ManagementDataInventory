import StockBarangPage from "./StockBarangPage";

export default function RawMaterialPage() {
  return (
    <StockBarangPage
      title="Raw Material"
      tipe="B"
      defaultUnit="ton"
      showTop5={true}
      showUsagePie={false}
      showDeptUsage={true}
    />
  );
}