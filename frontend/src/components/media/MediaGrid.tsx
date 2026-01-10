import React from 'react';
import {
    DndContext,
    closestCenter,
    KeyboardSensor,
    PointerSensor,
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
            className={`group relative aspect-square bg-gray-100 rounded-lg overflow-hidden shadow-sm hover:shadow-md transition-shadow ${isSelected ? 'ring-2 ring-indigo-600' : ''}`}
        >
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

            {/* Tags Overlay */}
            {image.tags && image.tags.length > 0 && (
                <div className="absolute bottom-0 left-0 right-0 p-2 flex flex-wrap gap-1 z-10 pointer-events-none">
                    {image.tags.map(tag => (
                        <span key={tag} className="bg-white/90 text-indigo-800 text-[10px] px-1.5 py-0.5 rounded flex items-center gap-1 shadow-sm pointer-events-auto">
                            {tag}
                            <button
                                onClick={(e) => { e.stopPropagation(); onRemoveTag(id, tag); }}
                                className="hover:text-red-600 font-bold leading-none"
                            >
                                ×
                            </button>
                        </span>
                    ))}
                </div>
            )}

            {/* Overlay Actions on Hover */}
            <div className={`absolute inset-0 bg-black transition-all flex justify-center items-center ${isSelected ? 'bg-opacity-10 opacity-100' : 'bg-opacity-0 opacity-0 group-hover:bg-opacity-40 group-hover:opacity-100'}`}>
                {/* Show delete button only if not selected (or always) */}
                {!isSelected && (
                    <Button
                        variant="danger"
                        onClick={(e) => {
                            e.stopPropagation(); // Prevent drag on click
                            onDelete(image.id);
                        }}
                        className="text-xs px-2 py-1"
                    >
                        Delete
                    </Button>
                )}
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
        useSensor(PointerSensor, {
            activationConstraint: {
                distance: 8,
            },
        }),
        useSensor(KeyboardSensor, {
            coordinateGetter: sortableKeyboardCoordinates,
        })
    );

    const handleDragEnd = (event: DragEndEvent) => {
        const { active, over } = event;

        if (active.id !== over?.id) {
            const oldIndex = images.findIndex((i) => i.id === active.id);
            const newIndex = images.findIndex((i) => i.id === over?.id);
            onReorder(arrayMove(images, oldIndex, newIndex));
        }
    };

    return (
        <DndContext
            sensors={sensors}
            collisionDetection={closestCenter}
            onDragEnd={handleDragEnd}
        >
            <SortableContext
                items={images.map(i => i.id)}
                strategy={rectSortingStrategy}
            >
                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                    {images.map((img) => (
                        <SortableMediaItem
                            key={img.id}
                            id={img.id}
                            image={img}
                            onDelete={onDelete}
                            isSelected={selectedIds.has(img.id)}
                            onToggle={onToggleSelection}
                            onRemoveTag={onRemoveTag}
                        />
                    ))}
                </div>
            </SortableContext>
        </DndContext>
    );
};
