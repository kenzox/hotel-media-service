import React from 'react';
import {
    DndContext,
    closestCenter,
    KeyboardSensor,
    MouseSensor,
    TouchSensor,
    useSensor,
    useSensors,
    type DragEndEvent
} from '@dnd-kit/core';
import {
    arrayMove,
    SortableContext,
    sortableKeyboardCoordinates,
    rectSortingStrategy,
    useSortable
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import type { ImageRecord } from '../../types';
import { Button } from '../common/Button';

// Sortable Item Component
const SortableMediaItem = ({ id, image, onDelete, isSelected, onToggle, onRemoveTag }: {
    id: string,
    image: ImageRecord,
    onDelete: (id: string) => void,
    isSelected: boolean,
    onToggle: (id: string) => void,
    onRemoveTag: (id: string, tag: string) => void
}) => {
    const {
        attributes,
        listeners,
        setNodeRef,
        transform,
        transition,
    } = useSortable({ id: id });

    const style = {
        transform: CSS.Transform.toString(transform),
        transition,
    };

    return (
        <div
            ref={setNodeRef}
            style={style}
            {...attributes}
            {...listeners}
            className={`group relative bg-white rounded-lg shadow-sm hover:shadow-md transition-shadow flex flex-col ${isSelected ? 'ring-2 ring-indigo-600' : ''}`}
        >
            <div className="relative aspect-square overflow-hidden rounded-t-lg bg-gray-100">
                <img
                    src={image.public_url}
                    alt="Hotel Media"
                    loading="lazy"
                    className="w-full h-full object-cover"
                />

                {/* Selection Checkbox (Top Left) */}
                <div className="absolute top-2 left-2 z-10" onPointerDown={(e) => e.stopPropagation()}>
                    <input
                        type="checkbox"
                        checked={isSelected}
                        onChange={() => onToggle(id)}
                        className="w-5 h-5 text-indigo-600 rounded focus:ring-indigo-500 cursor-pointer shadow-sm"
                    />
                </div>

                {/* Overlay Actions on Hover */}
                <div className={`absolute inset-0 bg-black transition-all flex justify-center items-center ${isSelected ? 'bg-opacity-10 opacity-100' : 'bg-opacity-0 opacity-0 group-hover:bg-opacity-40 group-hover:opacity-100'}`}>
                    {/* Show delete button only if not selected (or always) */}
                    {!isSelected && (
                        <Button
                            variant="danger"
                            onClick={(e) => {
                                e.stopPropagation();
                                onDelete(image.id);
                            }}
                            className="text-xs px-2 py-1"
                        >
                            Delete
                        </Button>
                    )}
                </div>
            </div>

            {/* Footer with Tags (Below Image) */}
            <div className="p-2 min-h-[40px] bg-white rounded-b-lg">
                <div className="flex flex-wrap gap-1">
                    {image.tags && image.tags.length > 0 ? (
                        image.tags.map(tag => (
                            <span key={tag} className="bg-gray-100 text-gray-700 text-[10px] px-1.5 py-0.5 rounded flex items-center gap-1 border border-gray-200">
                                {tag}
                                <button
                                    onClick={(e) => { e.stopPropagation(); onRemoveTag(id, tag); }}
                                    className="hover:text-red-600 font-bold leading-none text-gray-400"
                                >
                                    ×
                                </button>
                            </span>
                        ))
                    ) : (
                        <span className="text-[10px] text-gray-300 italic">No tags</span>
                    )}
                </div>
            </div>
        </div>
    );
};

interface MediaGridProps {
    images: ImageRecord[];
    onReorder: (items: ImageRecord[]) => void;
    onDelete: (id: string) => void;
    selectedIds: Set<string>;
    onToggleSelection: (id: string) => void;
    onRemoveTag: (id: string, tag: string) => void;
}

export const MediaGrid: React.FC<MediaGridProps> = ({ images, onReorder, onDelete, selectedIds, onToggleSelection, onRemoveTag }) => {
    const sensors = useSensors(
        useSensor(MouseSensor, {
            activationConstraint: {
                distance: 10,
            },
        }),
        useSensor(TouchSensor, {
            activationConstraint: {
                delay: 250,
                tolerance: 5,
            },
        }),
        useSensor(KeyboardSensor, {
            coordinateGetter: sortableKeyboardCoordinates,
        })
    );

    const handleDragEnd = (event: DragEndEvent) => {
        const { active, over } = event;

        if (over && active.id !== over.id) {
            const oldIndex = images.findIndex((img) => img.id === active.id);
            const newIndex = images.findIndex((img) => img.id === over.id);

            const newOrder = arrayMove(images, oldIndex, newIndex);
            onReorder(newOrder);
        }
    };

    return (
        <DndContext
            sensors={sensors}
            collisionDetection={closestCenter}
            onDragEnd={handleDragEnd}
        >
            <SortableContext
                items={images.map(img => img.id)}
                strategy={rectSortingStrategy}
            >
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
                    {images.map((image) => (
                        <SortableMediaItem
                            key={image.id}
                            id={image.id}
                            image={image}
                            onDelete={onDelete}
                            isSelected={selectedIds.has(image.id)}
                            onToggle={onToggleSelection}
                            onRemoveTag={onRemoveTag}
                        />
                    ))}
                </div>
            </SortableContext>
        </DndContext>
    );
};
