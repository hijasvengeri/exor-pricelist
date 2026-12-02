import Image from "next/image";

// public/logo.png is 1060 x 367
const RATIO = 1060 / 367;

/** EXOR Medical Systems logo. Set the height; the width follows. */
export default function BrandLogo({
    height = 40,
    className,
    style,
}: {
    height?: number;
    className?: string;
    style?: React.CSSProperties;
}) {
    return (
        <Image
            src="/logo.png"
            alt="EXOR Medical Systems"
            width={Math.round(height * RATIO)}
            height={height}
            priority
            className={className}
            style={{ display: "block", height, width: "auto", maxWidth: "100%", ...style }}
        />
    );
}
