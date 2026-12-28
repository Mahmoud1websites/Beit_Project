type Props = {
  label?: string;
  fullScreen?: boolean;
};

export default function Loader({ label = "Loading", fullScreen = false }: Props) {
  return (
    <div
      className={fullScreen ? "ui-loader ui-loader--screen" : "ui-loader"}
      role="status"
    >
      <span className="ui-spinner" aria-hidden />
      <span>{label}</span>
    </div>
  );
}
