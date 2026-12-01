import { memo } from 'react';
import { Handle, Position, type NodeProps } from '@xyflow/react';
import { BookOpen, Lightbulb, Flag, UserRound } from 'lucide-react';
import type { ComponentType } from '../types';

export type ResearchNodeData = {
  title: string;
  description: string;
  componentType: ComponentType;
  status?: string;
};

const config = {
  input: { label: 'ACTOR / INPUT', className: 'owner-input', Icon: UserRound },
  source: { label: 'SOURCE / EVIDENCE', className: 'source', Icon: BookOpen },
  node: { label: 'IDEA / SYSTEM FACTOR', className: 'hypothesis', Icon: Lightbulb },
  output: { label: 'CONSEQUENCE', className: 'finding', Icon: Flag },
};

function ResearchNode({ data, selected }: NodeProps) {
  const nodeData = data as ResearchNodeData;
  const item = config[nodeData.componentType];
  const Icon = item.Icon;

  return (
    <div className={`research-node ${item.className} ${selected ? 'selected' : ''}`}>
      <Handle id="target-top" type="target" position={Position.Top} />
      <Handle id="target-right" type="target" position={Position.Right} />
      <Handle id="target-bottom" type="target" position={Position.Bottom} />
      <Handle id="target-left" type="target" position={Position.Left} />
      <div className="node-kicker"><Icon size={13} /> {item.label}</div>
      <div className="node-title">{nodeData.title}</div>
      {nodeData.description && <div className="node-description">{nodeData.description}</div>}
      {nodeData.status && <span className="node-status">{nodeData.status}</span>}
      <Handle id="source-top" type="source" position={Position.Top} />
      <Handle id="source-right" type="source" position={Position.Right} />
      <Handle id="source-bottom" type="source" position={Position.Bottom} />
      <Handle id="source-left" type="source" position={Position.Left} />
    </div>
  );
}

export default memo(ResearchNode);

