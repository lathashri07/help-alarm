import Chip from './Chip.jsx';
import Meter from './Meter.jsx';

/** "Step 2 of 3" chip + progress bars (boards 1.4 to 1.6). `done` swaps the chip for a green label. */
export default function StepRow({ step, total = 3, done }) {
  return (
    <div className="flex items-center gap-3">
      {done ? (
        <Chip tone="ok">{done}</Chip>
      ) : (
        <Chip tone="selected" dot={false}>
          Step {step} of {total}
        </Chip>
      )}
      <Meter className="flex-1" level={step} total={total} label={`Step ${step} of ${total}`} />
    </div>
  );
}
