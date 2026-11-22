export default function StreakGrid({ days }) {
  return (
    <div className="learn-streak">
      <div className="learn-streak__header">
        <h2>Small steps add up</h2>
        <span>{days.filter(Boolean).length} active days</span>
      </div>
      <div className="learn-streak__grid" role="img" aria-label={`${days.filter(Boolean).length} learning days in the last two weeks`}>
        {days.map((active, index) => (
          <span
            key={index}
            className={`learn-streak__day${active ? ' is-active' : ''}`}
            title={`${active ? 'Studied' : 'Rest day'}, day ${index + 1}`}
          />
        ))}
      </div>
      <div className="learn-streak__legend"><span>14 days</span><span>Today</span></div>
    </div>
  )
}
