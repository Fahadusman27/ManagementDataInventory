import StockBarangPage from "./StockBarangPage";

export default function FinishingMaterialPage() {
  return (
    <StockBarangPage
      title="Finishing Material"
      tipe="P"
      defaultUnit="unit"
      showTop5={false}
      showUsagePie={true}
      showDeptUsage={false}
    />
  );
}