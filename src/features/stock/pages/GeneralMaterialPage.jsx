import StockBarangPage from "./StockBarangPage";

export default function GeneralMaterialPage() {
  return (
    <StockBarangPage
      title="General Material"
      tipe="A"
      defaultUnit="unit"
      showTop5={true}
      showUsagePie={true}
      showDeptUsage={false}
    />
  );
}

