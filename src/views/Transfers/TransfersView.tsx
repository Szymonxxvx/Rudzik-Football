import type { AppController } from '@/hooks/useAppController'
import Transfers from '@/views/Transfers/Transfers'
import { positions } from '@/constants/positions'

export function TransfersView({ ctx }: { ctx: AppController }) {
  const { addArrival, addDeparture, approveArrival, approveDeparture, arrivals, athletes, cleanupApprovedDeparture, departures, hasDepartureData, positionNeeds, protectedChangesVersion, setActive, setPositionNeeds, skipNextCloudPush } = ctx

  return (
    <Transfers
      athletes={athletes}
      positions={positions}
      arrivals={arrivals}
      departures={departures}
      needs={positionNeeds}
      cleanupDepartureIds={departures.filter(departure =>
        departure.status === 'approved' &&
        athletes.some(athlete => athlete.id === departure.athleteId && athlete.inactive) &&
        hasDepartureData(departure.athleteId)
      ).map(departure => departure.id)}
      onArrival={addArrival}
      onApproveArrival={id => {
        const arrival = arrivals.find(item => item.id === id)
        if (arrival) approveArrival(arrival, false)
      }}
      onDeparture={addDeparture}
      onApproveDeparture={id => {
        const departure = departures.find(item => item.id === id)
        if (departure) approveDeparture(departure, false)
      }}
      onCleanupDeparture={id => {
        const departure = departures.find(item => item.id === id)
        if (departure) cleanupApprovedDeparture(departure)
      }}
      onNeedsChange={needs => {
        protectedChangesVersion.current += 1
        skipNextCloudPush.current = false
        setPositionNeeds(needs)
      }}
      onBack={() => setActive('Dashboard')}
    />
  )
}
