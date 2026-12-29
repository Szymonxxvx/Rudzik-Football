import { useState } from 'react'
import type { AvatarBodyPart } from '@/types/test'

export function PlayerSilhouette({
  name,
  shirtNumber,
  headGoals,
  leftLegGoals,
  rightLegGoals,
  selectedBodyPart,
  onSelectBodyPart
}: {
  name: string
  shirtNumber: string
  headGoals: number
  leftLegGoals: number
  rightLegGoals: number
  selectedBodyPart: AvatarBodyPart | null
  onSelectBodyPart: (bodyPart: AvatarBodyPart) => void
}) {
  const [hoveredBodyPart, setHoveredBodyPart] = useState<AvatarBodyPart | null>(null)
  const displayNumber = shirtNumber === '—' ? '' : shirtNumber
  const zones: Array<{
    key: AvatarBodyPart
    label: string
    paths: string[]
  }> = [
    {
      key: 'backShoulders',
      label: 'Plecy / Barki',
      paths: [
        'M296 188 C309 178 329 171 350 165 C359 176 369 183 382 183 C395 183 405 177 414 166 C431 170 449 176 462 188 C478 203 482 230 484 258 L449 270 C441 240 430 219 410 207 L410 242 C394 252 369 252 354 242 L354 207 C334 219 325 240 318 270 L283 258 C286 231 285 204 296 188 Z'
      ]
    },
    {
      key: 'arms',
      label: 'Ramiona',
      paths: [
        'M293 184 C281 196 276 219 282 259 L318 270 C325 244 332 222 347 209 L354 244 C345 278 335 315 324 350 L305 392 C299 405 297 414 302 423 L311 433 C316 439 313 446 306 449 C296 452 284 445 279 435 C269 418 270 398 273 378 L280 329 C283 304 286 281 282 260 C277 237 281 207 293 184 Z',
        'M469 184 C481 196 486 219 480 259 L444 270 C437 244 430 222 415 209 L408 244 C417 278 427 315 438 350 L457 392 C463 405 465 414 460 423 L451 433 C446 439 449 446 456 449 C466 452 478 445 483 435 C493 418 492 398 489 378 L482 329 C479 304 476 281 480 260 C485 237 481 207 469 184 Z'
      ]
    },
    {
      key: 'chest',
      label: 'Klatka piersiowa',
      paths: [
        'M321 229 C333 212 345 203 356 198 L356 241 C371 252 394 252 410 241 L410 198 C423 206 436 220 444 239 C451 257 451 284 449 315 C426 326 404 331 382 331 C359 331 337 326 312 315 C310 284 312 251 321 229 Z'
      ]
    },
    {
      key: 'core',
      label: 'Brzuch / Core',
      paths: [
        'M312 315 C334 326 357 332 382 332 C407 332 430 326 449 315 L447 376 C431 386 407 390 382 391 C356 390 330 386 309 375 Z'
      ]
    },
    {
      key: 'rightLeg',
      label: 'Prawa noga',
      paths: [
        'M309 390 C330 397 352 401 379 396 L376 438 C375 461 373 481 369 494 C362 512 358 533 356 555 L353 604 C352 637 347 671 338 692 C332 701 319 705 307 703 C296 702 289 697 292 688 C297 678 308 662 311 644 C316 621 317 594 317 570 C318 543 316 518 310 496 C306 477 306 424 309 390 Z'
      ]
    },
    {
      key: 'leftLeg',
      label: 'Lewa noga',
      paths: [
        'M385 396 C412 401 434 397 455 390 C458 424 458 477 454 496 C450 513 451 535 453 557 L456 605 C458 638 463 671 472 692 C478 701 471 705 459 706 C447 706 435 701 429 692 C420 675 415 645 411 616 C408 590 408 570 408 549 C407 528 404 510 399 497 C394 483 390 462 389 438 Z'
      ]
    }
  ]

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: 6,
        width: '100%',
        maxWidth: 270,
        margin: '0 auto'
      }}
    >
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          width: 132,
          padding: '3px 10px',
          borderRadius: 999,
          background: '#18181b',
          border: '1px solid #3f3f46',
          fontSize: 11,
          fontWeight: 700
        }}
      >
        <span style={{ display: 'flex', alignItems: 'center', gap: 5, color: '#d4d4d8' }}>
          <span style={{ width: 6, height: 6, borderRadius: '50%', background: '#f97316' }} />
          Głowa
        </span>
        <span style={{ color: '#f97316', fontWeight: 800 }}>{headGoals}</span>
      </div>

      <div
        role="group"
        aria-label={`Sylwetka zawodnika ${name}, numer ${shirtNumber}`}
        style={{
          position: 'relative',
          width: '100%',
          aspectRatio: '1 / 1',
          borderRadius: 12,
          overflow: 'hidden',
          background: 'transparent'
        }}
      >
        <img
          src="/player-silhouette.png"
          alt={`Sylwetka zawodnika ${name}`}
          style={{
            width: '100%',
            height: '100%',
            objectFit: 'contain',
            display: 'block',
            userSelect: 'none'
          }}
        />

        <svg
          viewBox="0 0 768 768"
          preserveAspectRatio="none"
          role="group"
          aria-label="Klikalne partie ciała"
          style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', zIndex: 1 }}
        >
          {zones.map(zone => {
            const isSelected = selectedBodyPart === zone.key
            const isHovered = hoveredBodyPart === zone.key
            const active = isSelected || isHovered
            return (
              <g
                key={zone.key}
                role="button"
                tabIndex={0}
                aria-label={`${zone.label}. Pokaż wyniki przypisanych testów.`}
                aria-pressed={isSelected}
                onClick={() => onSelectBodyPart(zone.key)}
                onKeyDown={event => {
                  if (event.key === 'Enter' || event.key === ' ') {
                    event.preventDefault()
                    onSelectBodyPart(zone.key)
                  }
                }}
                onMouseEnter={() => setHoveredBodyPart(zone.key)}
                onMouseLeave={() => setHoveredBodyPart(null)}
                onFocus={() => setHoveredBodyPart(zone.key)}
                onBlur={() => setHoveredBodyPart(null)}
                style={{ cursor: 'pointer', outline: 'none' }}
              >
                <title>{zone.label}</title>
                {zone.paths.map((path, index) => (
                  <path
                    key={`${zone.key}-${index}`}
                    d={path}
                    fill={active ? '#f97316' : 'transparent'}
                    fillOpacity={isSelected ? 0.18 : isHovered ? 0.1 : 0}
                    stroke={active ? '#f97316' : 'transparent'}
                    strokeWidth={active ? 3 : 0}
                    strokeLinejoin="round"
                    strokeLinecap="round"
                    pointerEvents="all"
                  />
                ))}
              </g>
            )
          })}
        </svg>

        {/* Numer zawodnika zgrabnie wyśrodkowany na klatce piersiowej */}
        {displayNumber && (
          <span
            style={{
              position: 'absolute',
              top: '33.5%',
              left: '50%',
              transform: 'translate(-50%, -50%)',
              zIndex: 2,
              color: '#f97316',
              fontSize: 18,
              fontWeight: 800,
              letterSpacing: '-0.02em',
              lineHeight: 1,
              textShadow: '0 2px 6px rgba(0, 0, 0, 0.9)',
              pointerEvents: 'none',
              userSelect: 'none'
            }}
          >
            {displayNumber}
          </span>
        )}
      </div>

      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, width: '100%' }}>
        <div
          style={{
            flex: 1,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '3px 9px',
            borderRadius: 999,
            background: '#18181b',
            border: '1px solid #3f3f46',
            fontSize: 10.5,
            fontWeight: 700
          }}
        >
          <span style={{ display: 'flex', alignItems: 'center', gap: 5, color: '#d4d4d8' }}>
            <span style={{ width: 6, height: 6, borderRadius: '50%', background: '#f97316' }} />
            Prawa noga
          </span>
          <span style={{ color: '#f97316', fontWeight: 800 }}>{rightLegGoals}</span>
        </div>
        <div
          style={{
            flex: 1,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '3px 9px',
            borderRadius: 999,
            background: '#18181b',
            border: '1px solid #3f3f46',
            fontSize: 10.5,
            fontWeight: 700
          }}
        >
          <span style={{ display: 'flex', alignItems: 'center', gap: 5, color: '#d4d4d8' }}>
            <span style={{ width: 6, height: 6, borderRadius: '50%', background: '#f97316' }} />
            Lewa noga
          </span>
          <span style={{ color: '#f97316', fontWeight: 800 }}>{leftLegGoals}</span>
        </div>
      </div>
    </div>
  )
}
