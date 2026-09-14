import { ImageResponse } from 'next/og';

export const alt = 'First Party Truth: open standards for the machine mediated web';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          background: '#faf9f6',
        }}
      >
        <div style={{ width: 12, height: '100%', background: '#a42b22', display: 'flex' }} />
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            padding: '72px 84px 64px 72px',
            flex: 1,
          }}
        >
          <div
            style={{
              display: 'flex',
              fontSize: 26,
              letterSpacing: '0.14em',
              textTransform: 'uppercase',
              color: '#a42b22',
              fontWeight: 600,
            }}
          >
            FIRST PARTY TRUTH · OPEN STANDARDS
          </div>
          <div
            style={{
              display: 'flex',
              fontSize: 68,
              fontWeight: 700,
              lineHeight: 1.12,
              letterSpacing: '-0.015em',
              color: '#171512',
              maxWidth: 1000,
            }}
          >
            Machines answer for your organization every day. These standards give you the pen.
          </div>
          <div
            style={{
              display: 'flex',
              fontSize: 26,
              color: '#5c5751',
            }}
          >
            corrections.txt · offers.txt · Dark Share · firstpartytruth.vercel.app
          </div>
        </div>
      </div>
    ),
    size,
  );
}
