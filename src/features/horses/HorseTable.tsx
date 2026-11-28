import {
  Button,
  Chip,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TablePagination,
  TableRow,
} from '@mui/material';
import type { MouseEvent } from 'react';
import type { Horse } from '../../api/schemas';
import { classify, typeLabel } from '../../domain/classify';
import { display, formatNumber } from '../../domain/format';

interface HorseTableProps {
  horses: Horse[];
  page: number;
  onPageChange: (event: MouseEvent<HTMLButtonElement> | null, page: number) => void;
  onEdit: (horse: Horse) => void;
}

const ROWS_PER_PAGE = 10;

export function HorseTable({ horses, page, onPageChange, onEdit }: HorseTableProps) {
  const visibleHorses = horses.slice(page * ROWS_PER_PAGE, (page + 1) * ROWS_PER_PAGE);

  return (
    <Paper
      variant="outlined"
      sx={{ borderRadius: 3, overflow: 'hidden', backgroundColor: 'background.paper' }}
    >
      <TableContainer sx={{ overflowX: 'auto' }}>
        <Table aria-label="Horses and ponies" sx={{ minWidth: 720 }}>
          <TableHead>
            <TableRow>
              <TableCell>Name</TableCell>
              <TableCell>Favourite food</TableCell>
              <TableCell align="right">Height (cm)</TableCell>
              <TableCell align="right">Weight (kg)</TableCell>
              <TableCell>Type</TableCell>
              <TableCell align="right">Actions</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {visibleHorses.map((horse) => {
              const classification = typeLabel(classify(horse.profile));

              return (
                <TableRow
                  key={horse.id}
                  hover
                  sx={{ cursor: 'pointer' }}
                  onClick={() => onEdit(horse)}
                >
                  <TableCell>{display(horse.name)}</TableCell>
                  <TableCell>{display(horse.profile?.favouriteFood)}</TableCell>
                  <TableCell align="right">
                    {formatNumber(horse.profile?.physical?.height)}
                  </TableCell>
                  <TableCell align="right">
                    {formatNumber(horse.profile?.physical?.weight)}
                  </TableCell>
                  <TableCell>
                    {classification ? (
                      <Chip
                        label={classification}
                        size="small"
                        sx={{
                          height: 26,
                          borderRadius: 1.5,
                          fontWeight: 650,
                          backgroundColor: classification === 'Pony' ? '#edf2f7' : '#e8f3ef',
                          color: classification === 'Pony' ? '#49617a' : '#17634f',
                        }}
                      />
                    ) : (
                      '-'
                    )}
                  </TableCell>
                  <TableCell align="right">
                    <Button
                      size="small"
                      aria-label={horse.name?.trim() ? `Edit ${horse.name.trim()}` : 'Edit horse'}
                      onClick={(event) => {
                        event.stopPropagation();
                        onEdit(horse);
                      }}
                    >
                      Edit
                    </Button>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </TableContainer>
      <TablePagination
        component="div"
        count={horses.length}
        page={page}
        onPageChange={onPageChange}
        rowsPerPage={ROWS_PER_PAGE}
        rowsPerPageOptions={[10]}
      />
    </Paper>
  );
}
