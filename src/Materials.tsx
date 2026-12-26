import { memo } from 'react'
export const Materials = memo(function Materials() {
  return (
    <>
      <defs>
        <clipPath id="disc">
          <circle cx="300" cy="300" r="290" />
        </clipPath>
        <linearGradient id="edge" x2="0" y2="1">
          {['#ffeab1', '#d39051', '#874522', '#a15122', '#703319'].map(
            (c, i) => (
              <stop key={c} offset={i / 4} stopColor={c} />
            ),
          )}
        </linearGradient>
        <radialGradient id="rim">
          {['#fff0', '#9c470036', '#ffebbb8c', '#ffc37c', '#a7551a'].map(
            (c, i) => (
              <stop
                key={c}
                offset={[0.94, 0.97, 0.98, 0.989, 1][i]}
                stopColor={c}
              />
            ),
          )}
        </radialGradient>
        <linearGradient id="metal" x1=".2" y1="0" x2=".7" y2="1">
          {[
            '#fffbea',
            '#c9bfb1',
            '#796a5d',
            '#514035',
            '#bfab92',
            '#fff3d4',
          ].map((c, i) => (
            <stop key={c} offset={i / 5} stopColor={c} />
          ))}
        </linearGradient>
        <linearGradient id="pit" x2="0" y2="1">
          <stop stopColor="#180f0b" />
          <stop offset="1" stopColor="#694329" />
        </linearGradient>
        <linearGradient id="shine" x2="0" y2="1">
          {[
            '#14031777',
            '#ffffff40',
            '#ffffff10',
            '#17001e28',
            '#1e031888',
          ].map((c, i) => (
            <stop key={c} offset={[0, 0.22, 0.46, 0.76, 1][i]} stopColor={c} />
          ))}
        </linearGradient>
        <radialGradient id="cap" cx=".35" cy=".21" r=".82">
          {[
            '#ffffffaa',
            '#ffffff25',
            '#fff0',
            '#10002042',
            '#19051b88',
            '#ffffff70',
          ].map((c, i) => (
            <stop
              key={c}
              offset={[0, 0.27, 0.54, 0.84, 0.93, 1][i]}
              stopColor={c}
            />
          ))}
        </radialGradient>
        <pattern
          id="twist"
          patternUnits="userSpaceOnUse"
          width="10"
          height="20"
          patternTransform="skewX(-34)"
        >
          <linearGradient id="ply">
            {['#2a001699', '#fff2', '#ffffff55', '#fff0', '#1b001b55'].map(
              (c, i) => (
                <stop key={c} offset={i / 4} stopColor={c} />
              ),
            )}
          </linearGradient>
          <rect width="10" height="20" fill="url(#ply)" />
          <path
            d="M2 0V20M4 0V20M6 0V20M8 0V20"
            stroke="#fff"
            opacity=".27"
            strokeWidth=".65"
          />
        </pattern>
        <filter
          id="shade"
          x="-60%"
          y="-100%"
          width="220%"
          height="350%"
          colorInterpolationFilters="sRGB"
        >
          <feDropShadow
            dx="1"
            dy="5"
            stdDeviation="3"
            floodColor="#341502"
            floodOpacity=".65"
          />
        </filter>
      </defs>
      <circle cx="300" cy="308" r="291" fill="url(#edge)" />
      <circle cx="300" cy="300" r="291" fill="#ffdfa1" />
      <image
        href={import.meta.env.BASE_URL + 'maple.jpg'}
        width="600"
        height="600"
        clipPath="url(#disc)"
      />
      <circle cx="300" cy="300" r="291" fill="url(#rim)" />
      <circle
        cx="300"
        cy="301.5"
        r="275"
        stroke="#fff0bd"
        strokeWidth="2"
        fill="none"
      />
      <circle
        cx="300"
        cy="300"
        r="275"
        stroke="#a8642b"
        strokeWidth="1.7"
        fill="none"
      />
    </>
  )
})
export function Socket() {
  return (
    <>
      <circle cy="1" r="19" fill="#fff0be" />
      <circle r="19" fill="#844925" />
      <circle r="17.5" fill="url(#metal)" />
      <circle r="13" fill="url(#pit)" stroke="#433325" strokeWidth="1.5" />
      <path
        d="M-12 3A12 12 0 0 1 12 3"
        fill="none"
        stroke="#190f0a"
        strokeWidth="2"
      />
    </>
  )
}
export function Cap({ color }: { color: string }) {
  return (
    <g filter="url(#shade)">
      <circle r="22" cy="2" fill="#473529" />
      <circle r="22" fill="url(#metal)" />
      <circle r="19.3" fill={color} stroke="#2b0d2877" strokeWidth="1.4" />
      <circle r="19" fill="url(#cap)" />
      <path
        d="M-13 -7Q-8 -16 3 -14"
        stroke="white"
        opacity=".78"
        strokeWidth="2"
        strokeLinecap="round"
        fill="none"
      />
    </g>
  )
}
